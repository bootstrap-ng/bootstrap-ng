import { Component, signal } from '@angular/core';
import {
  BsComboboxInput,
  BsComboboxMenu,
  BsComboboxNoResults,
  BsComboboxOption,
  BsFormField,
  BsFormLabel,
} from 'bootstrap-ng';

@Component({
  selector: 'docs-combobox-editable-example',
  imports: [
    BsComboboxInput,
    BsComboboxMenu,
    BsComboboxOption,
    BsComboboxNoResults,
    BsFormField,
    BsFormLabel,
  ],
  templateUrl: './editable.html',
})
export class ComboboxEditableExample {
  protected readonly language = signal<unknown>(null);
}

import { Component, signal } from '@angular/core';
import {
  BsComboboxInput,
  BsComboboxMenu,
  BsComboboxOption,
  BsFormField,
  BsFormLabel,
  BsFormText,
} from 'bootstrap-ng';

@Component({
  selector: 'docs-combobox-free-entry-example',
  imports: [
    BsComboboxInput,
    BsComboboxMenu,
    BsComboboxOption,
    BsFormField,
    BsFormLabel,
    BsFormText,
  ],
  templateUrl: './free-entry.html',
})
export class ComboboxFreeEntryExample {
  protected readonly tags = signal<unknown>(['angular']);
}

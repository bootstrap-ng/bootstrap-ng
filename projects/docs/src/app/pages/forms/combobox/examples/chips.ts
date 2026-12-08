import { Component, signal } from '@angular/core';
import {
  BsComboboxInput,
  BsComboboxMenu,
  BsComboboxOption,
  BsFormField,
  BsFormLabel,
} from 'bootstrap-ng';

@Component({
  selector: 'docs-combobox-chips-example',
  imports: [BsComboboxInput, BsComboboxMenu, BsComboboxOption, BsFormField, BsFormLabel],
  templateUrl: './chips.html',
})
export class ComboboxChipsExample {
  protected readonly interests = signal<unknown>(['design']);
}

import { Component } from '@angular/core';
import { BsDatepicker, BsDatepickerToggle, BsFormLabel, BsFormText } from 'bootstrap-ng';

@Component({
  selector: 'docs-datepicker-toggle-example',
  imports: [BsDatepicker, BsDatepickerToggle, BsFormLabel, BsFormText],
  templateUrl: './toggle.html',
})
export class DatepickerToggleExample {}

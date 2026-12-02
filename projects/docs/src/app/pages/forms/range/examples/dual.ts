import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsDualRange, BsDualRangeValue } from 'bootstrap-ng';

@Component({
  selector: 'docs-range-dual-example',
  imports: [ReactiveFormsModule, BsDualRange],
  templateUrl: './dual.html',
})
export class RangeDualExample {
  protected readonly price = new FormControl<BsDualRangeValue>([200, 600], { nonNullable: true });
  protected readonly dollars = (value: number) => `$${value}`;
}

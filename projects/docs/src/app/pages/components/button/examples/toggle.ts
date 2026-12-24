import { Component, signal } from '@angular/core';
import { BsButton } from 'bootstrap-ng';

@Component({
  selector: 'docs-button-toggle-example',
  imports: [BsButton],
  templateUrl: './toggle.html',
})
export class ButtonToggleExample {
  protected readonly bold = signal(true);
  protected readonly italic = signal(false);
}

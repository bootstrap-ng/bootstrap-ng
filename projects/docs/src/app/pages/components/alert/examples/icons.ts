import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BsAlert } from 'bootstrap-ng';

@Component({
  selector: 'docs-alert-icons-example',
  imports: [BsAlert],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icons.html',
})
export class AlertIconsExample {}

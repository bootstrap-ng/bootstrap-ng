import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BsAlert } from 'bootstrap-ng';

@Component({
  selector: 'docs-alert-role-example',
  imports: [BsAlert],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './role.html',
})
export class AlertRoleExample {}

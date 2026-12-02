import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BsButton } from 'bootstrap-ng';

@Component({
  selector: 'docs-button-themes-example',
  imports: [BsButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './themes.html',
})
export class ButtonThemesExample {}

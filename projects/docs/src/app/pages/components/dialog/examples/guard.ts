import { Component, signal } from '@angular/core';
import { BsButton, BsCloseButton, BsDialog, BsDialogClose, BsFormControl } from 'bootstrap-ng';

@Component({
  selector: 'docs-dialog-guard-example',
  imports: [BsButton, BsCloseButton, BsDialog, BsDialogClose, BsFormControl],
  templateUrl: './guard.html',
})
export class DialogGuardExample {
  protected readonly name = signal('Ada');
  protected readonly warning = signal(false);

  protected readonly canClose = (): boolean => {
    if (this.name() === 'Ada' || this.warning()) {
      return true;
    }
    this.warning.set(true);
    return false;
  };

  protected reset(): void {
    this.name.set('Ada');
    this.warning.set(false);
  }
}

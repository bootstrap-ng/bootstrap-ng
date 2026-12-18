import { Component } from '@angular/core';
import { BsCloseButton, BsIcon, BsToast, BsToastClose } from 'bootstrap-ng';

@Component({
  selector: 'docs-toast-icon-example',
  imports: [BsToast, BsToastClose, BsCloseButton, BsIcon],
  templateUrl: './icon.html',
})
export class ToastIconExample {}

import { Component } from '@angular/core';
import { BsButton, BsCollapse, BsCollapseToggle } from 'bootstrap-ng';

@Component({
  selector: 'docs-collapse-parent-example',
  imports: [BsButton, BsCollapse, BsCollapseToggle],
  templateUrl: './parent.html',
})
export class CollapseParentExample {}

import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsButton, BsCollapse, BsCollapseToggle } from 'bootstrap-ng';

@Component({
  selector: 'docs-collapse-hash-example',
  imports: [BsButton, BsCollapse, BsCollapseToggle, RouterLink],
  templateUrl: './hash.html',
})
export class CollapseHashExample {}

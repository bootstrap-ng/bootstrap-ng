import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsTab, BsTabContent, BsTabPane, BsTabs } from 'bootstrap-ng';

@Component({
  selector: 'docs-tabs-hash-example',
  imports: [BsTab, BsTabContent, BsTabPane, BsTabs, RouterLink],
  templateUrl: './hash.html',
})
export class TabsHashExample {}

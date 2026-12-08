import { Component } from '@angular/core';
import { BsButton, BsMenu, BsMenuToggle, BsSubmenu, BsSubmenuTrigger } from 'bootstrap-ng';

@Component({
  selector: 'docs-menu-submenu-trigger-example',
  imports: [BsButton, BsMenu, BsMenuToggle, BsSubmenu],
  templateUrl: './submenu-trigger.html',
})
export class MenuSubmenuTriggerExample {
  protected readonly triggers: BsSubmenuTrigger[] = ['click', 'hover', 'both'];
}

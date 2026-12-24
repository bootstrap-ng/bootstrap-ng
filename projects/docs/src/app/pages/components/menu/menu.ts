import { Component } from '@angular/core';
import { DocsPage, DocsPageData } from '../../../shared/page';
import { MenuBasicExample } from './examples/basic';
import basicHtml from './examples/basic.html' with { loader: 'text' };
import { MenuContainerExample } from './examples/container';
import containerHtml from './examples/container.html' with { loader: 'text' };
import { MenuContentExample } from './examples/content';
import contentHtml from './examples/content.html' with { loader: 'text' };
import { MenuOptionsExample } from './examples/options';
import optionsHtml from './examples/options.html' with { loader: 'text' };
import { MenuSubmenusExample } from './examples/submenus';
import submenusHtml from './examples/submenus.html' with { loader: 'text' };
import { MenuSubmenuTriggerExample } from './examples/submenu-trigger';
import submenuTriggerHtml from './examples/submenu-trigger.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import submenuTriggerTs from './examples/submenu-trigger.ts' with { loader: 'text' };
import { MenuResponsiveExample } from './examples/responsive';
import responsiveHtml from './examples/responsive.html' with { loader: 'text' };
import { MenuReferenceExample } from './examples/reference';
import referenceHtml from './examples/reference.html' with { loader: 'text' };

const PAGE: DocsPageData = {
  title: 'Menu',
  lead: 'Menus of actions and links, Bootstrap 6\u2019s replacement for dropdowns, positioned with Floating UI.',
  bootstrapDocs: 'https://getbootstrap.com/docs/6.0/components/menu/',
  sections: [
    {
      id: 'basic',
      title: 'Example',
      description:
        'Pass the menu\u2019s template reference to <code>bsMenuToggle</code>. ArrowDown and ArrowUp on the toggle open the menu and focus the first or last <code>.menu-item</code>; Escape closes it and returns focus to the toggle.',
      example: MenuBasicExample,
      html: basicHtml,
    },
    {
      id: 'menu-content',
      title: 'Menu content',
      description:
        'Use <code>.menu-header</code>, <code>.menu-divider</code>, <code>.active</code>, disabled items, themes and <code>.menu-translucent</code>. Arrow keys skip disabled items.',
      example: MenuContentExample,
      html: contentHtml,
    },
    {
      id: 'options',
      title: 'Placement and closing',
      description:
        "Set <code>placement</code> to position the menu, and <code>autoClose</code> to choose which clicks close it: <code>true</code>, <code>'inside'</code>, <code>'outside'</code> or <code>false</code>.",
      example: MenuOptionsExample,
      html: optionsHtml,
    },
    {
      id: 'responsive-placement',
      title: 'Responsive placement',
      description:
        'Prefix a placement with a breakpoint (<code>sm</code>, <code>md</code>, <code>lg</code>, <code>xl</code> or <code>2xl</code>) to use it from that width up, such as <code>placement="bottom-start md:end-start"</code>. The value without a prefix applies below them, or <code>bottom-start</code> if there is none.',
      example: MenuResponsiveExample,
      html: responsiveHtml,
    },
    {
      id: 'offset-and-container',
      title: 'Offset and container',
      description:
        'A menu inside an element with <code>overflow: hidden</code> is cut off at its edge. Set <code>container="body"</code> to move the menu to the end of <code>&lt;body&gt;</code> while it is open, or pass a CSS selector or element; it returns to its place once it has closed. <code>offset</code> sets the distance from the toggle in pixels, or <code>[skidding, distance]</code> (<code>offset="16,12"</code> as an attribute) to also move it along the toggle.',
      example: MenuContainerExample,
      html: containerHtml,
    },
    {
      id: 'reference',
      title: 'Position reference',
      description:
        'Set <code>reference="parent"</code> to place the menu next to the parent of its toggle, such as the whole group of a split button. It also takes an element, or an object with <code>getBoundingClientRect()</code>, for example to open at the pointer.',
      example: MenuReferenceExample,
      html: referenceHtml,
    },
    {
      id: 'submenus',
      title: 'Submenus',
      description:
        'Wrap a <code>.menu-item</code> trigger and a nested <code>.menu</code> in an element with <code>bsSubmenu</code>. Submenus open on hover or click, and with ArrowRight (ArrowLeft in right-to-left pages); ArrowLeft or Escape closes them and returns focus to the trigger. They can be nested, and flip to the other side when there is no room.',
      example: MenuSubmenusExample,
      html: submenusHtml,
    },
    {
      id: 'submenu-trigger',
      title: 'Submenu trigger',
      description:
        "Set <code>submenuTrigger</code> on the menu to open its submenus on <code>'click'</code>, <code>'hover'</code> or <code>'both'</code> (the default). The keyboard opens them in every mode. A hovered submenu stays open for <code>submenuDelay</code> milliseconds (100 by default) after the pointer leaves it, so moving the pointer diagonally towards it doesn’t close it. <code>[hover]=\"false\"</code> on a <code>bsSubmenu</code> makes just that submenu open on click.",
      example: MenuSubmenuTriggerExample,
      html: submenuTriggerHtml,
      ts: submenuTriggerTs,
    },
  ],
  api: [
    {
      name: 'BsMenu',
      selector: '[bsMenu]',
      exportAs: 'bsMenu',
      inputs: [
        {
          name: 'open',
          type: 'boolean',
          default: 'false',
          description: 'Whether the menu is open. Supports [(open)].',
        },
        {
          name: 'placement',
          type: 'BsResponsivePlacement',
          default: "'bottom-start'",
          description: 'Where the menu appears next to its toggle.',
        },
        {
          name: 'strategy',
          type: "'absolute' | 'fixed'",
          default: "'absolute'",
          description: "CSS position of the menu. 'fixed' escapes ancestors with overflow: hidden.",
        },
        {
          name: 'autoClose',
          type: "boolean | 'inside' | 'outside'",
          default: 'true',
          description: 'Which clicks close the menu.',
        },
        {
          name: 'offset',
          type: 'number | [skidding, distance] | function',
          default: '2',
          description:
            "Distance from the toggle in pixels, or [skidding, distance] to also move it along the toggle, or a function that returns either. Takes '16,12' as an attribute.",
        },
        {
          name: 'boundary',
          type: "'clippingParents' | HTMLElement",
          default: "'clippingParents'",
          description: 'What the menu and its submenus have to stay inside of.',
        },
        {
          name: 'reference',
          type: "'toggle' | 'parent' | HTMLElement | BsVirtualElement",
          default: "'toggle'",
          description:
            "What the menu is placed next to: its toggle, the toggle's parent, an element, or an object with getBoundingClientRect().",
        },
        {
          name: 'display',
          type: "'dynamic' | 'static'",
          default: "'dynamic'",
          description: "'static' leaves the position to CSS.",
        },
        {
          name: 'container',
          type: 'boolean | string | HTMLElement',
          default: 'false',
          description:
            "Where the menu is attached while open: true or 'body' for the end of the page body, or a CSS selector or element. It returns to its place once closed.",
        },
        {
          name: 'submenuTrigger',
          type: "'click' | 'hover' | 'both'",
          default: "'both'",
          description: 'What opens its submenus. The keyboard works in every mode.',
        },
        {
          name: 'submenuDelay',
          type: 'number',
          default: '100',
          description: 'Milliseconds a hovered submenu stays open after the pointer leaves it.',
        },
        {
          name: 'id',
          type: 'string',
          default: 'generated',
          description: 'Element id, used for aria-controls on the toggle.',
        },
      ],
      outputs: [
        {
          name: 'openChange',
          type: 'boolean',
          description: 'Emits when the menu opens or closes from inside.',
        },
        { name: 'shown', type: 'void', description: 'Emits after the menu is shown.' },
        { name: 'hidden', type: 'void', description: 'Emits after the menu is hidden.' },
      ],
      methods: [
        {
          name: 'show(focus?)',
          type: 'void',
          description: "Opens the menu. Pass 'first' or 'last' to focus that item.",
        },
        { name: 'hide()', type: 'void', description: 'Closes the menu.' },
        { name: 'toggle()', type: 'void', description: 'Toggles the menu.' },
        {
          name: 'update()',
          type: 'Promise<void>',
          description: 'Positions the menu again.',
        },
        { name: 'isOpen', type: 'Signal<boolean>', description: 'Current open state.' },
      ],
    },
    {
      name: 'BsMenuToggle',
      selector: '[bsMenuToggle]',
      inputs: [
        {
          name: 'bsMenuToggle',
          type: 'BsMenu',
          default: 'required',
          description: 'The menu to toggle.',
        },
      ],
    },
    {
      name: 'BsSubmenu',
      selector: '[bsSubmenu]',
      exportAs: 'bsSubmenu',
      inputs: [
        {
          name: 'hover',
          type: 'boolean',
          default: 'true',
          description:
            "false opens this submenu only on click and keyboard, whatever the menu's submenuTrigger.",
        },
      ],
      methods: [
        { name: 'open()', type: 'void', description: 'Opens the submenu.' },
        { name: 'close()', type: 'void', description: 'Closes the submenu and its submenus.' },
        { name: 'isOpen', type: 'Signal<boolean>', description: 'Current open state.' },
      ],
    },
  ],
};

@Component({
  selector: 'docs-menu-page',
  imports: [DocsPage],
  template: '<docs-page [page]="page" />',
})
export default class MenuPage {
  protected readonly page = PAGE;
}

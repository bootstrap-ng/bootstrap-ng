import { Component } from '@angular/core';
import { DocsPage, DocsPageData } from '../../../shared/page';
import { PopoverBasicExample } from './examples/basic';
import basicHtml from './examples/basic.html' with { loader: 'text' };
import { PopoverPlacementExample } from './examples/placement';
import placementHtml from './examples/placement.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import placementTs from './examples/placement.ts' with { loader: 'text' };
import { PopoverTemplateExample } from './examples/template';
import templateHtml from './examples/template.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import templateTs from './examples/template.ts' with { loader: 'text' };
import { PopoverResponsiveExample } from './examples/responsive';
import responsiveHtml from './examples/responsive.html' with { loader: 'text' };

const PAGE: DocsPageData = {
  title: 'Popover',
  lead: 'Popovers with an optional header, opened by clicking their trigger and positioned with Floating UI.',
  bootstrapDocs: 'https://getbootstrap.com/docs/6.0/components/popover/',
  sections: [
    {
      id: 'basic',
      title: 'Example',
      description:
        'Pass the body to <code>bsPopover</code> and the header to <code>popoverTitle</code>. Click the trigger again or press Escape to close it.',
      example: PopoverBasicExample,
      html: basicHtml,
    },
    {
      id: 'placement',
      title: 'Placement',
      description:
        'Set <code>placement</code> to <code>top</code>, <code>end</code>, <code>bottom</code> or <code>start</code>. Popovers flip when there is no room.',
      example: PopoverPlacementExample,
      html: placementHtml,
      ts: placementTs,
    },
    {
      id: 'responsive-placement',
      title: 'Responsive placement',
      description:
        'Prefix a placement with a breakpoint (<code>sm</code>, <code>md</code>, <code>lg</code>, <code>xl</code> or <code>2xl</code>) to use it from that width up, such as <code>placement="top md:end"</code>. The value without a prefix applies below them, or <code>top</code> if there is none.',
      example: PopoverResponsiveExample,
      html: responsiveHtml,
    },
    {
      id: 'template',
      title: 'Templates and triggers',
      description:
        'Pass <code>ng-template</code> references for rich content, and set <code>trigger="hover focus"</code> to open on hover and focus instead of click. Tab from the trigger moves into a popover with links or buttons, and Tab from its last control continues after the trigger. With <code>trigger="focus"</code>, the popover closes on the next click elsewhere, but clicks inside it don’t close it, so users can select its text or use its controls.',
      example: PopoverTemplateExample,
      html: templateHtml,
      ts: templateTs,
    },
  ],
  api: [
    {
      name: 'BsPopover',
      selector: '[bsPopover]',
      exportAs: 'bsPopover',
      inputs: [
        {
          name: 'bsPopover',
          type: 'string | TemplateRef',
          default: 'undefined',
          description: 'Content of the popover body.',
        },
        {
          name: 'popoverTitle',
          type: 'string | TemplateRef',
          default: 'undefined',
          description: 'Content of the header. Left out when empty.',
        },
        {
          name: 'placement',
          type: 'BsResponsivePlacement',
          default: "'top'",
          description:
            'Where the tip appears. start and end follow the text direction. Flips when there is no room.',
        },
        {
          name: 'trigger',
          type: 'string',
          default: "'click'",
          description: 'Space-separated hover, focus, click, or manual.',
        },
        {
          name: 'delay',
          type: 'number | { show, hide }',
          default: '0',
          description: 'Milliseconds before showing and hiding, or one for each.',
        },
        {
          name: 'offset',
          type: 'number | [skidding, distance] | function | null',
          default: '8',
          description:
            "Distance from the trigger in pixels, [skidding, distance] to also move it along the trigger, or a function that gets { placement, reference, floating } and returns either. Takes '0,8' as an attribute.",
        },
        {
          name: 'fallbackPlacements',
          type: 'BsPlacement[]',
          default: "['top', 'right', 'bottom', 'left']",
          description: 'Placements to try, in order, when there is no room.',
        },
        {
          name: 'boundary',
          type: "'clippingParents' | HTMLElement",
          default: "'clippingParents'",
          description: 'What the tip has to stay inside of.',
        },
        {
          name: 'container',
          type: 'boolean | string | HTMLElement',
          default: 'false',
          description:
            "Where the tip is attached: true or 'body', a CSS selector or an element. false is the open dialog around the trigger, or the body.",
        },
        {
          name: 'customClass',
          type: 'string',
          default: "''",
          description: 'Classes added to the tip.',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: 'Keeps the tip hidden.',
        },
        {
          name: 'animation',
          type: 'boolean',
          default: 'true',
          description: 'Fades the tip in and out.',
        },
      ],
      outputs: [
        { name: 'shown', type: 'void', description: 'Emits after the tip is shown.' },
        { name: 'hidden', type: 'void', description: 'Emits after the tip is hidden and removed.' },
      ],
      methods: [
        { name: 'show()', type: 'Promise<void>', description: 'Shows the tip.' },
        { name: 'hide()', type: 'Promise<void>', description: 'Hides the tip.' },
        { name: 'toggle()', type: 'Promise<void>', description: 'Toggles the tip.' },
        {
          name: 'update()',
          type: 'Promise<void>',
          description: 'Positions the tip again.',
        },
        { name: 'isOpen', type: 'Signal<boolean>', description: 'Whether the tip is shown.' },
      ],
    },
  ],
};

@Component({
  selector: 'docs-popover-page',
  imports: [DocsPage],
  template: '<docs-page [page]="page" />',
})
export default class PopoverPage {
  protected readonly page = PAGE;
}

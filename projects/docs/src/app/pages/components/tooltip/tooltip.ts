import { Component } from '@angular/core';
import { DocsPage, DocsPageData } from '../../../shared/page';
import { TooltipBasicExample } from './examples/basic';
import basicHtml from './examples/basic.html' with { loader: 'text' };
import { TooltipTemplateExample } from './examples/template';
import templateHtml from './examples/template.html' with { loader: 'text' };
import { TooltipOptionsExample } from './examples/options';
import optionsHtml from './examples/options.html' with { loader: 'text' };
import { TooltipResponsiveExample } from './examples/responsive';
import responsiveHtml from './examples/responsive.html' with { loader: 'text' };

const PAGE: DocsPageData = {
  title: 'Tooltip',
  lead: 'Tooltips positioned with Floating UI, shown on hover and keyboard focus and dismissed with Escape.',
  bootstrapDocs: 'https://getbootstrap.com/docs/6.0/components/tooltip/',
  sections: [
    {
      id: 'basic',
      title: 'Example',
      description:
        'Pass the text to <code>bsTooltip</code> and choose a <code>placement</code>. The trigger gets <code>aria-describedby</code> while the tooltip is shown.',
      example: TooltipBasicExample,
      html: basicHtml,
    },
    {
      id: 'responsive-placement',
      title: 'Responsive placement',
      description:
        'Prefix a placement with a breakpoint (<code>sm</code>, <code>md</code>, <code>lg</code>, <code>xl</code> or <code>2xl</code>) to use it from that width up, such as <code>placement="top md:end"</code>. The value without a prefix applies below them, or <code>top</code> if there is none.',
      example: TooltipResponsiveExample,
      html: responsiveHtml,
    },
    {
      id: 'template',
      title: 'Rich content',
      description:
        'Pass an <code>ng-template</code> instead of text for formatted content. Text is always rendered as text, never as HTML. Angular drops spaces that sit alone between two tags, so write <code>&amp;ngsp;</code> where one must stay.',
      example: TooltipTemplateExample,
      html: templateHtml,
    },
    {
      id: 'options',
      title: 'Triggers and delay',
      description:
        'Use <code>trigger</code> for <code>click</code> or <code>manual</code> control, and <code>delay</code> to wait before showing and hiding.',
      example: TooltipOptionsExample,
      html: optionsHtml,
    },
  ],
  api: [
    {
      name: 'BsTooltip',
      selector: '[bsTooltip]',
      exportAs: 'bsTooltip',
      inputs: [
        {
          name: 'bsTooltip',
          type: 'string | TemplateRef',
          default: 'undefined',
          description: 'Content of the tooltip. Nothing shows when empty.',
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
          default: "'hover focus'",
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
          default: '6',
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
  selector: 'docs-tooltip-page',
  imports: [DocsPage],
  template: '<docs-page [page]="page" />',
})
export default class TooltipPage {
  protected readonly page = PAGE;
}

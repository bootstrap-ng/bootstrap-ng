import { Component } from '@angular/core';
import { DocsPage, DocsPageData } from '../../../shared/page';
import { ScrollspyBasicExample } from './examples/basic';
import basicHtml from './examples/basic.html' with { loader: 'text' };
// @ts-expect-error The text loader returns the file's source, not the module.
import basicTs from './examples/basic.ts' with { loader: 'text' };
import { ScrollspyNavbarExample } from './examples/navbar';
import navbarHtml from './examples/navbar.html' with { loader: 'text' };
import { ScrollspyNestedExample } from './examples/nested';
import nestedHtml from './examples/nested.html' with { loader: 'text' };
import { ScrollspyListGroupExample } from './examples/list-group';
import listGroupHtml from './examples/list-group.html' with { loader: 'text' };

const PAGE: DocsPageData = {
  title: 'Scrollspy',
  lead: 'Highlights the navigation link of the section scrolled into view.',
  bootstrapDocs: 'https://getbootstrap.com/docs/6.0/components/scrollspy/',
  sections: [
    {
      id: 'basic',
      title: 'Example',
      description:
        'Put <code>bsScrollspy</code> on the element that holds the sections and pass it the element that holds the links. Each link\u2019s <code>href</code> is <code>#</code> and a section id. The active link gets <code>.active</code> and <code>aria-current="true"</code>. Clicking a link scrolls to its section without leaving the page; add <code>smoothScroll</code> to animate it.',
      example: ScrollspyBasicExample,
      html: basicHtml,
      ts: basicTs,
    },
    {
      id: 'navbar',
      title: 'Navbar',
      description:
        'Links can sit anywhere in the element you pass, including in a <code>bsMenu</code>. When a link in a menu is active, its menu toggle gets <code>.active</code> too.',
      example: ScrollspyNavbarExample,
      html: navbarHtml,
    },
    {
      id: 'nested',
      title: 'Nested nav',
      description:
        'Scrollspy also works with nested navigation. When a nested link is active, the link just before its nav is active too.',
      example: ScrollspyNestedExample,
      html: nestedHtml,
    },
    {
      id: 'list-group',
      title: 'List group',
      description: 'Scrollspy works with list groups as well.',
      example: ScrollspyListGroupExample,
      html: listGroupHtml,
    },
  ],
  api: [
    {
      name: 'BsScrollspy',
      selector: '[bsScrollspy]',
      exportAs: 'bsScrollspy',
      inputs: [
        {
          name: 'bsScrollspy',
          type: 'HTMLElement',
          default: 'required',
          description: 'The element holding the links.',
        },
        {
          name: 'topMargin',
          type: 'string',
          default: "'12%'",
          description: 'Position of the activation line, as a percentage or in pixels.',
        },
        {
          name: 'smoothScroll',
          type: 'boolean',
          default: 'false',
          description: 'Scrolls smoothly to a section when its link is clicked.',
        },
        {
          name: 'rootMargin',
          type: 'string | null',
          default: 'null',
          description:
            'rootMargin of the IntersectionObserver that finds the active section. Replaces topMargin.',
        },
        {
          name: 'threshold',
          type: 'number | number[] | string',
          default: '0',
          description:
            'threshold of that observer: how much of a section, from 0 to 1, has to be in view to become active. Several can be a list or, as an attribute, "0,0.5".',
        },
      ],
      outputs: [
        {
          name: 'activate',
          type: 'string',
          description: 'Emits the id of each section that becomes active.',
        },
      ],
      methods: [
        {
          name: 'refresh()',
          type: 'void',
          description: 'Finds the links and sections again.',
        },
        {
          name: 'activeId',
          type: 'Signal<string | null>',
          description: 'Id of the active section.',
        },
      ],
    },
  ],
};

@Component({
  selector: 'docs-scrollspy-page',
  imports: [DocsPage],
  template: '<docs-page [page]="page" />',
})
export default class ScrollspyPage {
  protected readonly page = PAGE;
}

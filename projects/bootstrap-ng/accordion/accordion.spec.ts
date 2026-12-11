import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BsAccordion, BsAccordionBody, BsAccordionHeader, BsAccordionItem } from './accordion';

@Component({
  imports: [BsAccordion, BsAccordionItem, BsAccordionHeader, BsAccordionBody],
  template: `
    <div bsAccordion theme="primary" size="sm" [exclusive]="exclusive()">
      <details bsAccordionItem [(open)]="first">
        <summary bsAccordionHeader>One</summary>
        <div bsAccordionBody>Body one</div>
      </details>
      <details bsAccordionItem>
        <summary bsAccordionHeader>Two</summary>
        <div bsAccordionBody>Body two</div>
      </details>
    </div>
  `,
})
class Host {
  readonly exclusive = signal(true);
  readonly first = signal(true);
}

@Component({
  imports: [BsAccordion, BsAccordionItem, BsAccordionHeader, BsAccordionBody],
  template: `
    <div bsAccordion flush>
      <details bsAccordionItem #item="bsAccordionItem" (openChange)="changes.push($event)">
        <summary bsAccordionHeader>One</summary>
        <div bsAccordionBody>Body one</div>
      </details>
    </div>
  `,
})
class MethodsHost {
  changes: boolean[] = [];
}

describe('BsAccordion', () => {
  it('renders Bootstrap markup', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement.querySelector('[bsAccordion]');
    expect([...root.classList].sort()).toEqual(['accordion', 'accordion-sm', 'theme-primary']);
    const items = root.querySelectorAll('details');
    expect(items[0].classList).toContain('accordion-item');
    expect(items[0].querySelector('summary')?.classList).toContain('accordion-header');
    expect(items[0].querySelector('summary svg.accordion-icon')).not.toBeNull();
    expect(items[0].querySelector('.accordion-body')?.textContent).toBe('Body one');
  });

  it('shares a group name only when exclusive', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const items: NodeListOf<HTMLDetailsElement> = fixture.nativeElement.querySelectorAll('details');
    const name = items[0].getAttribute('name');
    expect(name).toMatch(/^bs-accordion-\d+$/);
    expect(items[1].getAttribute('name')).toBe(name);

    fixture.componentInstance.exclusive.set(false);
    await fixture.whenStable();
    expect(items[0].hasAttribute('name')).toBe(false);
  });

  it('syncs open state both ways', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const first: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    expect(first.open).toBe(true);

    fixture.componentInstance.first.set(false);
    await fixture.whenStable();
    expect(first.open).toBe(false);

    first.open = true;
    first.dispatchEvent(new Event('toggle'));
    await fixture.whenStable();
    expect(fixture.componentInstance.first()).toBe(true);
  });

  it('closes the other items when one opens', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const items: NodeListOf<HTMLDetailsElement> = fixture.nativeElement.querySelectorAll('details');
    items[1].querySelector('summary')!.click();
    await vi.waitFor(() => expect(fixture.componentInstance.first()).toBe(false));
    expect(items[0].open).toBe(false);
    expect(items[1].open).toBe(true);
  });

  it('opens and closes from its methods', async () => {
    const fixture = TestBed.createComponent(MethodsHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement.querySelector('[bsAccordion]');
    expect(root.classList).toContain('accordion-flush');
    const details: HTMLDetailsElement = root.querySelector('details')!;
    const item = fixture.debugElement
      .query(By.directive(BsAccordionItem))
      .injector.get(BsAccordionItem);

    // Let the browser's toggle event for each change fire before the next one.
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    };

    item.show();
    await settle();
    expect(details.open).toBe(true);
    item.toggle();
    await settle();
    expect(details.open).toBe(false);
    item.hide();
    await settle();
    expect(item.isOpen()).toBe(false);
    expect(fixture.componentInstance.changes).toEqual([true, false]);
  });

  describe('without interpolate-size', () => {
    // Bootstrap's panel transition, with sizes that cannot interpolate to `auto`, as in Safari.
    const css = `
      .accordion-item { interpolate-size: numeric-only; }
      .accordion-item::details-content {
        block-size: 0;
        overflow-y: clip;
        transition: content-visibility 0.2s ease allow-discrete, block-size 0.2s ease allow-discrete;
      }
      .accordion-item[open]::details-content { block-size: auto; }
      .accordion-header { display: block; block-size: 30px; }
      .accordion-body { block-size: 50px; }
    `;
    let style: HTMLStyleElement;

    beforeEach(() => {
      style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
      const supports = CSS.supports.bind(CSS);
      vi.spyOn(CSS, 'supports').mockImplementation((property: string, value?: string) =>
        property === 'interpolate-size'
          ? false
          : value === undefined
            ? supports(property)
            : supports(property, value),
      );
    });

    afterEach(() => {
      style.remove();
      vi.restoreAllMocks();
    });

    const animateSpy = () => vi.spyOn(Element.prototype, 'animate');
    const calls = (spy: ReturnType<typeof animateSpy>, details: HTMLDetailsElement) =>
      spy.mock.contexts
        .map((context, i) => [context, spy.mock.calls[i]] as const)
        .filter(([context]) => context === details)
        .map(([, [keyframes, options]]) => ({
          blockSize: (keyframes as PropertyIndexedKeyframes)['blockSize'],
          options,
        }));

    it('animates the panel open and shut', async () => {
      const fixture = TestBed.createComponent(Host);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 300));
      const items: NodeListOf<HTMLDetailsElement> =
        fixture.nativeElement.querySelectorAll('details');
      const animate = animateSpy();

      items[1].querySelector('summary')!.click();
      await vi.waitFor(() => expect(calls(animate, items[0]).length).toBe(1));
      await vi.waitFor(() => expect(calls(animate, items[1]).length).toBe(1));
      const options = { duration: 200, easing: 'ease', delay: 0 };
      expect(calls(animate, items[1])).toEqual([{ blockSize: ['30px', '80px'], options }]);
      expect(calls(animate, items[0])).toEqual([{ blockSize: ['80px', '30px'], options }]);
      expect(items[0].style.overflow).toBe('clip');
      expect(items[0].classList).toContain('bs-accordion-shown');

      await new Promise((resolve) => setTimeout(resolve, 300));
      for (const item of items) {
        expect(item.style.overflow).toBe('');
        expect(item.classList).not.toContain('bs-accordion-shown');
        expect(item.classList).not.toContain('bs-accordion-frozen');
      }
      expect(items[0].getBoundingClientRect().height).toBe(30);
      expect(items[1].getBoundingClientRect().height).toBe(80);
    });

    it('reverses an animation that is still running', async () => {
      const fixture = TestBed.createComponent(Host);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 300));
      const second: HTMLDetailsElement = fixture.nativeElement.querySelectorAll('details')[1];
      const animate = animateSpy();

      second.querySelector('summary')!.click();
      await vi.waitFor(() => expect(calls(animate, second).length).toBe(1));
      await new Promise((resolve) => setTimeout(resolve, 80));
      second.querySelector('summary')!.click();
      await vi.waitFor(() => expect(calls(animate, second).length).toBe(2));

      const [from, to] = calls(animate, second)[1]?.blockSize as string[];
      expect(Number.parseFloat(from ?? '')).toBeGreaterThan(30);
      expect(Number.parseFloat(from ?? '')).toBeLessThan(80);
      expect(to).toBe('30px');
      expect(calls(animate, second)[1]?.options).toMatchObject({ duration: 200, easing: 'ease' });

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(second.open).toBe(false);
      expect(second.getBoundingClientRect().height).toBe(30);
      expect(second.classList).not.toContain('bs-accordion-frozen');
    });

    it('stays still on first render', async () => {
      const animate = animateSpy();
      const fixture = TestBed.createComponent(Host);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(fixture.nativeElement.querySelector('details').open).toBe(true);
      expect(animate).not.toHaveBeenCalled();
    });

    it('stays still without a transition', async () => {
      style.textContent = css.replaceAll(/transition: [^;]+;/g, '');
      const fixture = TestBed.createComponent(Host);
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 50));
      const animate = animateSpy();

      fixture.nativeElement.querySelectorAll('summary')[1].click();
      await vi.waitFor(() => expect(fixture.componentInstance.first()).toBe(false));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(animate).not.toHaveBeenCalled();
    });
  });
});

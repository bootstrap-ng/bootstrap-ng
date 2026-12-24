import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsScrollspy } from './scrollspy';

@Component({
  imports: [BsScrollspy],
  template: `
    <nav #toc class="nav">
      <a class="nav-link" href="#one">One</a>
      <a class="nav-link" href="#two">Two</a>
      <a class="nav-link" href="#three">Three</a>
    </nav>
    <div
      class="content"
      [bsScrollspy]="toc"
      (activate)="activated.push($event)"
      style="height: 200px; overflow-y: auto; position: relative">
      <section id="one" style="height: 300px">One</section>
      <section id="two" style="height: 300px">Two</section>
      <section id="three" style="height: 100px">Three</section>
    </div>
  `,
})
class Host {
  activated: string[] = [];
}

@Component({
  imports: [BsScrollspy],
  template: `
    <nav #a class="nav nav-a">
      <a class="nav-link parent" href="#top">Sections</a>
      <nav class="nav">
        <a class="nav-link" href="#first">First</a>
        <a class="nav-link" href="#second">Second</a>
      </nav>
    </nav>
    <nav #b class="nav nav-b">
      <a class="nav-link" href="#first">First</a>
      <a class="nav-link" href="#second">Second</a>
    </nav>
    @if (shown()) {
      <div
        [bsScrollspy]="useB() ? b : a"
        style="height: 200px; overflow-y: auto; position: relative">
        <section id="first" style="height: 300px">First</section>
        <section id="second" style="height: 300px">Second</section>
      </div>
    }
  `,
})
class SwitchHost {
  readonly shown = signal(true);
  readonly useB = signal(false);
}

@Component({
  imports: [BsScrollspy],
  template: `
    <nav #toc class="nav">
      <a class="nav-link" href="#px-one">One</a>
      <a class="nav-link" href="#px-two">Two</a>
      <a class="nav-link" href="#px-three">Three</a>
    </nav>
    <div
      class="content"
      [bsScrollspy]="toc"
      topMargin="100px"
      [style.height.px]="height()"
      style="overflow-y: auto; position: relative">
      <section id="px-one" style="height: 300px">One</section>
      <section id="px-two" style="height: 300px">Two</section>
      <section id="px-three" style="height: 300px">Three</section>
    </div>
  `,
})
class PixelHost {
  readonly height = signal(400);
}

describe('BsScrollspy', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const content = root.querySelector<HTMLElement>('.content')!;
    const link = (hash: string) => root.querySelector<HTMLElement>(`[href="#${hash}"]`)!;
    return { fixture, host: fixture.componentInstance, content, link };
  }

  it('activates the first section at the top', async () => {
    const { host, link } = await setup();
    await vi.waitFor(() => expect(link('one').classList).toContain('active'));
    expect(link('one').getAttribute('aria-current')).toBe('true');
    expect(host.activated).toEqual(['one']);
  });

  it('follows the scroll position and activates the last section at the bottom', async () => {
    const { host, content, link } = await setup();
    content.scrollTop = 320;
    await vi.waitFor(() => expect(link('two').classList).toContain('active'));
    expect(link('one').classList).not.toContain('active');
    expect(link('one').hasAttribute('aria-current')).toBe(false);
    content.scrollTop = content.scrollHeight;
    await vi.waitFor(() => expect(link('three').classList).toContain('active'));
    expect(host.activated.at(-1)).toBe('three');
  });

  it('scrolls to a section on click without leaving the page', async () => {
    const { content, link } = await setup();
    const href = location.href;
    link('two').click();
    await vi.waitFor(() => expect(content.scrollTop).toBeGreaterThan(250));
    expect(location.pathname).toBe(new URL(href).pathname);
    expect(location.hash).toBe('#two');
    expect(document.activeElement?.id).toBe('two');
    history.replaceState(null, '', href);
  });

  it('leaves modifier clicks, which open a new tab or window, to the browser', async () => {
    const { content, link } = await setup();
    const href = location.href;
    const prevented: boolean[] = [];
    const record = (event: MouseEvent) => {
      prevented.push(event.defaultPrevented);
      // Keep the test page from navigating.
      event.preventDefault();
    };
    document.addEventListener('click', record);
    for (const modifier of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey'] as const) {
      link('two').dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, [modifier]: true }),
      );
    }
    document.removeEventListener('click', record);
    expect(prevented).toEqual([false, false, false, false]);
    expect(content.scrollTop).toBe(0);
    expect(location.href).toBe(href);
  });

  it('keeps a pixel top margin in place when the scroll area resizes', async () => {
    const fixture = TestBed.createComponent(PixelHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const content = root.querySelector<HTMLElement>('.content')!;
    const link = (hash: string) => root.querySelector<HTMLElement>(`[href="#${hash}"]`)!;
    await vi.waitFor(() => expect(link('px-one').classList).toContain('active'));

    fixture.componentInstance.height.set(200);
    await fixture.whenStable();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // The second section's top is 80px down, above the 100px activation line.
    content.scrollTop = 220;
    await vi.waitFor(() => expect(link('px-two').classList).toContain('active'));
  });

  describe('cleanup', () => {
    async function setupSwitch() {
      const fixture = TestBed.createComponent(SwitchHost);
      await fixture.whenStable();
      const root: HTMLElement = fixture.nativeElement;
      const link = (nav: 'a' | 'b') =>
        root.querySelector<HTMLElement>(`.nav-${nav} [href="#first"]`)!;
      await vi.waitFor(() => expect(link('a').classList).toContain('active'));
      const parent = root.querySelector<HTMLElement>('.parent')!;
      expect(parent.classList).toContain('active');
      return { fixture, host: fixture.componentInstance, link, parent };
    }

    it('clears the active link when the nav changes', async () => {
      const { fixture, host, link, parent } = await setupSwitch();
      host.useB.set(true);
      await fixture.whenStable();
      await vi.waitFor(() => expect(link('b').classList).toContain('active'));
      for (const element of [link('a'), parent]) {
        expect(element.classList).not.toContain('active');
        expect(element.hasAttribute('aria-current')).toBe(false);
      }
    });

    it('clears the active link when destroyed', async () => {
      const { fixture, host, link, parent } = await setupSwitch();
      host.shown.set(false);
      await fixture.whenStable();
      for (const element of [link('a'), parent]) {
        expect(element.classList).not.toContain('active');
        expect(element.hasAttribute('aria-current')).toBe(false);
      }
    });
  });
});

@Component({
  imports: [BsScrollspy],
  template: `
    <nav #toc class="list-group">
      <a class="list-group-item" href="/elsewhere">Elsewhere</a>
      <a class="list-group-item" href="#">Top</a>
      <a class="list-group-item disabled" href="#edge-one">Disabled</a>
      <a class="list-group-item" href="#edge-outside">Outside</a>
      <a class="list-group-item" href="#edge-%E0%A4%A">Malformed</a>
      <a class="list-group-item" href="#caf%C3%A9">Café</a>
      <a class="list-group-item parent" href="/group">Group</a>
      <div class="list-group">
        <a class="list-group-item nested" href="#edge-one">One</a>
        <a class="list-group-item again" href="#edge-one">One again</a>
      </div>
    </nav>
    <section id="edge-outside">Outside</section>
    <div
      class="content"
      [bsScrollspy]="toc"
      [smoothScroll]="smooth()"
      style="height: 200px; overflow-y: auto; position: relative">
      <section id="café" style="height: 300px">Café</section>
      <section id="edge-one" tabindex="0" style="height: 300px">One</section>
    </div>
  `,
})
class EdgeHost {
  readonly smooth = signal(false);
}

@Component({
  imports: [BsScrollspy],
  template: `
    <nav #toc class="nav"><a class="nav-link" href="#nowhere">Nowhere</a></nav>
    @if (shown()) {
      <div [bsScrollspy]="toc" topMargin="80px">
        <section id="page-one" style="height: 50px">One</section>
      </div>
    }
  `,
})
class PageHost {
  readonly shown = signal(true);
}

describe('BsScrollspy links', () => {
  async function setup() {
    const fixture = TestBed.createComponent(EdgeHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const content = root.querySelector<HTMLElement>('.content')!;
    const click = (selector: string, init: MouseEventInit = {}) => {
      let handled = false;
      const record = (event: MouseEvent) => {
        handled = event.defaultPrevented;
        // Keep the test page from navigating.
        event.preventDefault();
      };
      document.addEventListener('click', record, { once: true });
      root
        .querySelector(selector)!
        .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
      return handled;
    };
    return { fixture, host: fixture.componentInstance, root, content, click };
  }

  afterEach(() => vi.restoreAllMocks());

  it('only handles links to sections inside the scroll area', async () => {
    const { root, click } = await setup();
    await vi.waitFor(() =>
      expect(root.querySelector('[href="#caf%C3%A9"]')!.classList).toContain('active'),
    );
    const href = location.href;
    const selectors = [
      '[href="/elsewhere"]',
      '[href="#"]',
      '.disabled',
      '[href="#edge-outside"]',
      '[href="#edge-%E0%A4%A"]',
    ];
    const handled = Object.fromEntries(selectors.map((selector) => [selector, click(selector)]));
    expect(handled).toEqual(Object.fromEntries(selectors.map((selector) => [selector, false])));
    expect(location.href).toBe(href);
    expect(root.querySelector('.disabled')!.classList).not.toContain('active');
  });

  it('leaves clicks that are already handled or use another button', async () => {
    const { root, click } = await setup();
    root.querySelector('.nested')!.addEventListener('click', (event) => event.preventDefault(), {
      once: true,
    });
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    click('.nested');
    click('.nested', { button: 1 });
    expect(scroll).not.toHaveBeenCalled();
  });

  it('scrolls smoothly unless the user prefers reduced motion', async () => {
    const { fixture, host, root, click } = await setup();
    const href = location.href;
    const scroll = vi
      .spyOn(HTMLElement.prototype, 'scrollIntoView')
      .mockImplementation(() => undefined);
    click('.nested');
    expect(scroll).toHaveBeenLastCalledWith({ behavior: 'auto', block: 'start' });

    host.smooth.set(true);
    await fixture.whenStable();
    click('.nested');
    expect(scroll).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'start' });

    const matchMedia = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      query === '(prefers-reduced-motion: reduce)'
        ? ({ matches: true } as MediaQueryList)
        : matchMedia(query),
    );
    click('.again');
    expect(scroll).toHaveBeenLastCalledWith({ behavior: 'auto', block: 'start' });
    // Every link to the section scrolls to it, and its own tabindex is kept.
    expect(scroll.mock.contexts.at(-1)).toBe(root.querySelector('#edge-one'));
    expect(root.querySelector('#edge-one')!.getAttribute('tabindex')).toBe('0');
    history.replaceState(null, '', href);
  });

  it('marks the parent list group item of a nested link', async () => {
    const { root, content } = await setup();
    content.scrollTop = content.scrollHeight;
    const parent = root.querySelector('.parent')!;
    await vi.waitFor(() => expect(parent.classList).toContain('active'));
    expect(parent.getAttribute('aria-current')).toBe('true');
    // One of the two links to the section is marked, not both.
    expect(root.querySelectorAll('.list-group .list-group .active')).toHaveLength(1);
    expect(root.querySelector('[href="#caf%C3%A9"]')!.classList).not.toContain('active');
  });
});

describe('BsScrollspy without a scroll area', () => {
  afterEach(() => vi.restoreAllMocks());

  it('watches the window size for a pixel top margin and stops when destroyed', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const fixture = TestBed.createComponent(PageHost);
    await fixture.whenStable();
    const resize = added.mock.calls.find(([type]) => type === 'resize')?.[1];
    expect(resize).toBeDefined();
    // No link points to a section, so nothing becomes active and no sentinel is added.
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(root.querySelector('.active')).toBeNull();

    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect(removed).toHaveBeenCalledWith('resize', resize);
  });
});

describe('BsScrollspy observer options', () => {
  @Component({
    imports: [BsScrollspy],
    template: `
      <nav #toc><a href="#observed">Observed</a></nav>
      <div [bsScrollspy]="toc" [rootMargin]="rootMargin()" [threshold]="threshold()">
        <section id="observed">Observed</section>
      </div>
    `,
  })
  class ObserverHost {
    readonly rootMargin = signal<string | null>('0px 0px -40%');
    readonly threshold = signal<string | number | number[]>('0,0.5');
  }

  it('passes rootMargin and threshold on, and falls back to topMargin', async () => {
    const observe = vi.spyOn(IntersectionObserver.prototype, 'observe');
    const observers = () =>
      observe.mock.contexts
        .filter((_, index) => (observe.mock.calls[index]?.[0] as HTMLElement).id === 'observed')
        .map((context) => {
          const observer = context as IntersectionObserver;
          return [observer.rootMargin, observer.thresholds];
        });
    const fixture = TestBed.createComponent(ObserverHost);
    document.body.append(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
    expect(observers()).toEqual([['0px 0px -40% 0px', [0, 0.5]]]);

    fixture.componentInstance.rootMargin.set(null);
    await fixture.whenStable();
    expect(observers().at(-1)).toEqual(['0px 0px -88% 0px', [0, 0.5]]);

    // Out of range values would throw.
    fixture.componentInstance.threshold.set(50);
    await fixture.whenStable();
    expect(observers().at(-1)).toEqual(['0px 0px -88% 0px', [1]]);
    fixture.componentInstance.threshold.set([0.25, -1]);
    await fixture.whenStable();
    expect(observers().at(-1)).toEqual(['0px 0px -88% 0px', [0, 0.25]]);
    fixture.componentInstance.threshold.set([]);
    await fixture.whenStable();
    expect(observers().at(-1)).toEqual(['0px 0px -88% 0px', [0]]);
    observe.mockRestore();
  });
});

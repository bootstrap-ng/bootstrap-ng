import { Location } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsCollapse, BsCollapseToggle } from './collapse';

@Component({
  imports: [BsCollapse, BsCollapseToggle],
  template: `
    <button type="button" [bsCollapseToggle]="c">Toggle</button>
    <a href="#" [bsCollapseToggle]="c">Link</a>
    <div bsCollapse #c="bsCollapse" [(open)]="open" (shown)="shown = shown + 1">Content</div>
  `,
})
class Host {
  readonly open = signal(false);
  shown = 0;
}

@Component({
  imports: [BsCollapse],
  template: `
    <div class="group"></div>
    <div #group class="group">
      <div bsCollapse [parent]="group" open>One</div>
      <div bsCollapse [parent]="group" [(open)]="two">Two</div>
      <div bsCollapse parent=".group">Three</div>
      <div bsCollapse open>Not grouped</div>
    </div>
  `,
})
class ParentHost {
  readonly two = signal(false);
}

@Component({
  imports: [BsCollapse],
  template: `
    <div bsCollapse id="hash one" hash [(open)]="one">One</div>
    <div bsCollapse id="hash-two" [hash]="hash()">Two</div>
  `,
})
class HashHost {
  readonly one = signal(false);
  readonly hash = signal(false);
}

@Component({
  imports: [BsCollapse],
  template: `
    <div #group>
      <div bsCollapse [parent]="group" open>One</div>
      <div bsCollapse id="grouped" hash [parent]="group" (shown)="shown = shown + 1">Two</div>
      <div bsCollapse [parent]="group" open>Three</div>
    </div>
  `,
})
class HashParentHost {
  shown = 0;
}

describe('BsCollapse', () => {
  it('toggles the show class and ARIA state from a toggle', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    const content: HTMLElement = fixture.nativeElement.querySelector('.collapse');

    expect(content.id).toMatch(/^bs-collapse-\d+$/);
    expect(button.getAttribute('aria-controls')).toBe(content.id);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('role')).toBeNull();
    expect(link.getAttribute('role')).toBe('button');

    button.click();
    await fixture.whenStable();
    expect(content.classList).toContain('show');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.open()).toBe(true);
    await vi.waitFor(() => expect(fixture.componentInstance.shown).toBe(1));

    link.click();
    await fixture.whenStable();
    expect(content.classList).not.toContain('show');
  });

  it('toggles from a link with Space, like a button', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    link.dispatchEvent(space);
    await fixture.whenStable();
    expect(space.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.open()).toBe(true);

    // Holding Space repeats keydown, which doesn't toggle again.
    const repeat = new KeyboardEvent('keydown', {
      key: ' ',
      repeat: true,
      bubbles: true,
      cancelable: true,
    });
    link.dispatchEvent(repeat);
    await fixture.whenStable();
    expect(repeat.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.open()).toBe(true);
  });

  it('opens and closes from its API, emitting only for the state it ends in', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const content: HTMLElement = fixture.nativeElement.querySelector('.collapse');
    const collapse = fixture.debugElement.children[2].injector.get(BsCollapse);
    const hidden = vi.fn();
    collapse.hidden.subscribe(hidden);
    // Wait for the first-frame `transition: none` to clear, or it wipes the inline style.
    await vi.waitFor(() => expect(content.style.transition).toBe(''));
    // Long enough that a slow runner can't finish the opening transition before `hide()`.
    content.style.transition = 'opacity 0.5s';

    collapse.show();
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(content.classList).toContain('show');
    // Closed again before the opening transition ends: no `shown`.
    collapse.hide();
    collapse.hide();
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    await vi.waitFor(() => expect(hidden).toHaveBeenCalledTimes(1), { timeout: 2000 });
    expect(host.shown).toBe(0);
  });

  it('follows the bound open state', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.open.set(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.collapse').classList).toContain('show');
  });

  it('accepts a static open attribute', async () => {
    @Component({
      imports: [BsCollapse],
      template: `<div bsCollapse open>Content</div>`,
    })
    class StaticHost {}
    const fixture = TestBed.createComponent(StaticHost);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.collapse').classList).toContain('show');
  });

  it('skips the opening transition when it renders already open', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    const content: HTMLElement = fixture.nativeElement.querySelector('.collapse');
    expect(content.style.transition).toBe('none');

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(content.style.transition).toBe('');
    });
  });

  it('closes the others with the same parent when one opens', async () => {
    const fixture = TestBed.createComponent(ParentHost);
    await fixture.whenStable();
    const collapses = fixture.debugElement
      .queryAll((element) => element.classes['collapse'] ?? false)
      .map((element) => element.injector.get(BsCollapse));
    const open = () => collapses.map((collapse) => collapse.isOpen());
    expect(open()).toEqual([true, false, false, true]);

    fixture.componentInstance.two.set(true);
    await fixture.whenStable();
    expect(open()).toEqual([false, true, false, true]);

    // A selector finds the same parent as the element: the closest, not the first on the page.
    collapses[2]?.show();
    await fixture.whenStable();
    expect(open()).toEqual([false, false, true, true]);
    expect(fixture.componentInstance.two()).toBe(false);
  });

  describe('with a URL fragment', () => {
    it('opens and scrolls to the content on load', async () => {
      TestBed.inject(Location).go('/#hash%20one');
      const fixture = TestBed.createComponent(HashHost);
      const content: HTMLElement = fixture.nativeElement.querySelector('.collapse');
      const scroll = vi.spyOn(content, 'scrollIntoView');
      await fixture.whenStable();
      expect(content.classList).toContain('show');
      expect(fixture.componentInstance.one()).toBe(true);
      await vi.waitFor(() => expect(scroll).toHaveBeenCalledOnce());
    });

    it('closes the others with the same parent on load, and emits `shown`', async () => {
      TestBed.inject(Location).go('/#grouped');
      const fixture = TestBed.createComponent(HashParentHost);
      await fixture.whenStable();
      const open = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.show')];
      expect(open.map((element) => element.textContent)).toEqual(['Two']);
      await vi.waitFor(() => expect(fixture.componentInstance.shown).toBe(1));
    });

    it('opens on navigation, only with `hash`, and stays closed when closed', async () => {
      const fixture = TestBed.createComponent(HashHost);
      await fixture.whenStable();
      const location = TestBed.inject(Location);
      const collapse = fixture.debugElement.children[1].injector.get(BsCollapse);

      // The Angular router navigates like this, without a `hashchange` event.
      location.go(`${location.path()}#hash-two`);
      await fixture.whenStable();
      expect(collapse.isOpen()).toBe(false);

      fixture.componentInstance.hash.set(true);
      await fixture.whenStable();
      expect(collapse.isOpen()).toBe(true);

      collapse.hide();
      location.go(`${location.path()}?page=2#hash-two`);
      await fixture.whenStable();
      expect(collapse.isOpen()).toBe(false);

      location.go('/#%');
      location.go('/#hash-two');
      await fixture.whenStable();
      expect(collapse.isOpen()).toBe(true);

      collapse.hide();
      location.go('/');
      location.back();
      await vi.waitFor(() => expect(collapse.isOpen()).toBe(true));
    });
  });
});

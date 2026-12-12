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
});

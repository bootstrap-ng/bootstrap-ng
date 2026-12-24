import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsButton, BsButtonSize, BsButtonVariant } from './button';

@Component({
  imports: [BsButton],
  template: `
    <button type="button" bsButton theme="primary">Default</button>
    <button type="button" [bsButton]="variant()" [size]="size()" icon aria-label="Icon">X</button>
  `,
})
class Host {
  readonly variant = signal<BsButtonVariant>('outline');
  readonly size = signal<BsButtonSize>('sm');
}

describe('BsButton', () => {
  it('defaults to a solid button', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [first] = fixture.nativeElement.querySelectorAll('button');
    expect(first.className).toBe('btn-solid theme-primary');
  });

  it('maps variant, size and icon to classes', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const second: HTMLButtonElement = fixture.nativeElement.querySelectorAll('button')[1];
    expect(second.classList).toContain('btn-outline');
    expect(second.classList).toContain('btn-sm');
    expect(second.classList).toContain('btn-icon');

    fixture.componentInstance.variant.set('link');
    fixture.componentInstance.size.set('md');
    await fixture.whenStable();
    expect(second.classList).toContain('btn');
    expect(second.classList).toContain('btn-link');
    expect(second.classList).not.toContain('btn-outline');
    expect(second.classList).not.toContain('btn-sm');
  });
});

describe('BsButton with pressed', () => {
  @Component({
    imports: [BsButton],
    template: `
      <button type="button" bsButton [(pressed)]="pressed">Bold</button>
      <button type="button" bsButton class="active" [attr.aria-pressed]="true">Own state</button>
    `,
  })
  class ToggleHost {
    readonly pressed = signal<boolean | null>(false);
  }

  it('toggles on click, and leaves a state the app manages alone', async () => {
    const fixture = TestBed.createComponent(ToggleHost);
    await fixture.whenStable();
    const [toggle, own]: HTMLButtonElement[] = fixture.nativeElement.querySelectorAll('button');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle.classList).not.toContain('active');

    toggle.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.pressed()).toBe(true);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.classList).toContain('active');

    fixture.componentInstance.pressed.set(null);
    await fixture.whenStable();
    expect(toggle.hasAttribute('aria-pressed')).toBe(false);
    toggle.click();
    expect(fixture.componentInstance.pressed()).toBeNull();

    own.click();
    await fixture.whenStable();
    expect(own.getAttribute('aria-pressed')).toBe('true');
    expect(own.classList).toContain('active');
  });
});

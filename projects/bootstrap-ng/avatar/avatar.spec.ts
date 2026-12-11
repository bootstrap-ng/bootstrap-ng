import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsAvatar } from './avatar';

@Component({
  imports: [BsAvatar],
  template: `
    <span bsAvatar [src]="src()" alt="Ada" size="lg" [status]="status()">AL</span>
    <span bsAvatar class="initials" theme="primary" subtle>CD</span>
  `,
})
class Host {
  readonly src = signal<string | null>(null);
  readonly status = signal<'busy' | 'online'>('busy');
}

describe('BsAvatar', () => {
  it('shows initials, classes and a labelled status', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [first, second] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[bsAvatar]'),
    );
    expect(first.className).toBe('avatar avatar-lg');
    expect(first.textContent).toContain('AL');
    const status = first.querySelector('.avatar-status')!;
    expect(status.className).toBe('avatar-status status-busy');
    expect(status.getAttribute('role')).toBe('img');
    expect(status.getAttribute('aria-label')).toBe('Busy');
    expect(second.classList).toContain('avatar-subtle');
    expect(second.classList).toContain('theme-primary');
    expect(second.classList).toContain('initials');
  });

  it('shows the image and falls back to initials when it fails', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.src.set('/does-not-exist.png');
    await fixture.whenStable();
    const avatar: HTMLElement = fixture.nativeElement.querySelector('[bsAvatar]');
    const img = avatar.querySelector('img')!;
    expect(img.className).toBe('avatar-img');
    expect(img.alt).toBe('Ada');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(avatar.querySelector('img')).toBeNull();
    });
    expect(avatar.textContent).toContain('AL');
  });

  it('falls back to initials when the image failed before its error listener was added', async () => {
    // As after server rendering: the image fails before hydration listens for `error`.
    const listen = HTMLImageElement.prototype.addEventListener;
    const spy = vi
      .spyOn(HTMLImageElement.prototype, 'addEventListener')
      .mockImplementation(function (this: HTMLImageElement, type, ...rest) {
        if (type !== 'error') {
          listen.call(this, type, ...rest);
        }
      });
    try {
      const fixture = TestBed.createComponent(Host);
      fixture.componentInstance.src.set('/does-not-exist.png');
      await fixture.whenStable();
      const avatar: HTMLElement = fixture.nativeElement.querySelector('[bsAvatar]');
      const img = avatar.querySelector('img')!;
      await vi.waitFor(() => {
        expect(img.complete).toBe(true);
      });
      expect(avatar.querySelector('img')).not.toBeNull();
      // The next render, such as hydration's, finds the broken image.
      fixture.componentInstance.status.set('online');
      await vi.waitFor(async () => {
        await fixture.whenStable();
        expect(avatar.querySelector('img')).toBeNull();
      });
      expect(avatar.textContent).toContain('AL');
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps an image that loaded', async () => {
    const fixture = TestBed.createComponent(Host);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"></svg>';
    fixture.componentInstance.src.set(`data:image/svg+xml,${encodeURIComponent(svg)}`);
    await fixture.whenStable();
    const img: HTMLImageElement = fixture.nativeElement.querySelector('img');
    await img.decode();
    fixture.componentInstance.src.set(`data:image/svg+xml,${encodeURIComponent(svg)}#same`);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 50));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('img')).not.toBeNull();
  });
});

import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsIconRegistry } from 'bootstrap-ng/icon';
import { BsTheme } from 'bootstrap-ng/util';
import { BsAlert, BsAlertRole, provideBsAlertConfig } from './alert';

@Component({
  imports: [BsAlert],
  template: `
    <div
      bsAlert
      class="extra"
      [theme]="theme()"
      [dismissible]="dismissible()"
      (closed)="closed = true">
      <p>Hello</p>
    </div>
  `,
})
class Host {
  readonly theme = signal<BsTheme | null>('success');
  readonly dismissible = signal(false);
  closed = false;
}

@Component({
  imports: [BsAlert],
  template: `
    <button type="button" class="before">Before</button>
    <div bsAlert dismissible class="first" role="status">First</div>
    <button type="button" class="after">After</button>
    <div bsAlert dismissible class="last">Last</div>
  `,
})
class FocusHost {}

@Component({
  imports: [BsAlert],
  template: `<div bsAlert [role]="role()">Hello</div>`,
})
class RoleHost {
  readonly role = signal<BsAlertRole>('note');
}

@Component({
  imports: [BsAlert],
  template: `
    <div
      bsAlert
      theme="warning"
      style="line-height: 30px"
      [icon]="icon()"
      iconLibrary="test"
      [iconLabel]="iconLabel()">
      <p>Careful</p>
    </div>
  `,
})
class IconHost {
  readonly icon = signal<string | null>('warning');
  readonly iconLabel = signal<string | null>(null);
}

describe('BsAlert', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement.querySelector('[bsAlert]');
    return { fixture, el };
  }

  it('renders Bootstrap classes and keeps user classes', async () => {
    const { el } = await setup();
    expect(el.classList).toContain('alert');
    expect(el.classList).toContain('theme-success');
    expect(el.classList).toContain('extra');
    expect(el.getAttribute('role')).toBe('alert');
  });

  it('updates the theme class', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.theme.set('danger');
    await fixture.whenStable();
    expect(el.classList).toContain('theme-danger');
    expect(el.classList).not.toContain('theme-success');
  });

  it('only renders a close button when dismissible', async () => {
    const { fixture, el } = await setup();
    expect(el.querySelector('.btn-close')).toBeNull();
    fixture.componentInstance.dismissible.set(true);
    await fixture.whenStable();
    expect(el.querySelector('.btn-close')?.getAttribute('aria-label')).toBe('Close');
  });

  it('hides itself and emits closed when the close button is clicked', async () => {
    const { fixture, el } = await setup();
    fixture.componentInstance.dismissible.set(true);
    await fixture.whenStable();
    (el.querySelector('.btn-close') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(fixture.componentInstance.closed).toBe(true));
    await fixture.whenStable();
    expect(el.hidden).toBe(true);
  });

  it('keeps a role set on the element, for alerts present when the page loads', async () => {
    const fixture = TestBed.createComponent(FocusHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.first')!.getAttribute('role')).toBe('status');
    expect(root.querySelector('.last')!.getAttribute('role')).toBe('alert');
  });

  it('sets the role from the role input, or none for null', async () => {
    const fixture = TestBed.createComponent(RoleHost);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement.querySelector('[bsAlert]');
    expect(el.getAttribute('role')).toBe('note');
    fixture.componentInstance.role.set('status');
    await fixture.whenStable();
    expect(el.getAttribute('role')).toBe('status');
    fixture.componentInstance.role.set(null);
    await fixture.whenStable();
    expect(el.hasAttribute('role')).toBe(false);
  });

  it('takes its default role from the config', async () => {
    TestBed.configureTestingModule({ providers: [provideBsAlertConfig({ role: 'note' })] });
    const fixture = TestBed.createComponent(FocusHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.first')!.getAttribute('role')).toBe('status');
    expect(root.querySelector('.last')!.getAttribute('role')).toBe('note');
  });

  it('moves focus out of the alert when it closes', async () => {
    const fixture = TestBed.createComponent(FocusHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const first = root.querySelector<HTMLButtonElement>('.first .btn-close')!;
    first.focus();
    first.click();
    expect(document.activeElement).toBe(root.querySelector('.after'));
    // At the end of the page, focus goes back to the previous control.
    const last = root.querySelector<HTMLButtonElement>('.last .btn-close')!;
    last.focus();
    last.click();
    expect(document.activeElement).toBe(root.querySelector('.after'));
  });

  describe('icon', () => {
    async function setupIcon() {
      // Stands in for Bootstrap's utility, which the tests don't load.
      const style = document.head.appendChild(document.createElement('style'));
      style.textContent = '.d-flex { display: flex; }';
      onTestFinished(() => style.remove());
      TestBed.inject(BsIconRegistry).register('test', {
        icons: {
          warning:
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"/></svg>',
        },
      });
      const fixture = TestBed.createComponent(IconHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement.querySelector('[bsAlert]');
      return { fixture, el };
    }

    it('renders no icon by default', async () => {
      const { el } = await setup();
      expect(el.querySelector('bs-icon')).toBeNull();
    });

    it('shows the named icon before the message', async () => {
      const { el } = await setupIcon();
      const wrapper = el.firstElementChild as HTMLElement;
      expect(wrapper.classList).toContain('alert-icon');
      expect(wrapper.classList).toContain('flex-shrink-0');
      const icon = wrapper.querySelector('bs-icon')!;
      expect(icon.querySelector('svg path')!.getAttribute('d')).toBe('M0 0h16v16H0z');
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(wrapper.nextElementSibling!.textContent).toBe('Careful');
    });

    it('centers the icon on the first line of text', async () => {
      const { el } = await setupIcon();
      const wrapper = el.querySelector<HTMLElement>('.alert-icon')!;
      expect(wrapper.getBoundingClientRect().height).toBe(30);
    });

    it('gives the icon an accessible name with iconLabel', async () => {
      const { fixture, el } = await setupIcon();
      fixture.componentInstance.iconLabel.set('Warning:');
      await fixture.whenStable();
      const icon = el.querySelector('bs-icon')!;
      expect(icon.getAttribute('role')).toBe('img');
      expect(icon.getAttribute('aria-label')).toBe('Warning:');
      expect(icon.hasAttribute('aria-hidden')).toBe(false);
    });

    it('removes the icon when icon is cleared', async () => {
      const { fixture, el } = await setupIcon();
      fixture.componentInstance.icon.set(null);
      await fixture.whenStable();
      expect(el.querySelector('.alert-icon')).toBeNull();
    });
  });
});

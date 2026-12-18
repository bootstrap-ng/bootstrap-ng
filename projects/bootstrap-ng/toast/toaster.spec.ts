import { Component, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsIconRegistry } from 'bootstrap-ng/icon';
import { BsToastContext, BsToaster } from './toaster';

@Component({
  template: `<ng-template #tpl let-toast
    ><button type="button" (click)="toast.hide()">Undo</button></ng-template
  >`,
})
class Host {
  readonly tpl = viewChild.required<TemplateRef<BsToastContext>>('tpl');
}

describe('BsToaster', () => {
  const container = () => document.querySelector<HTMLElement>('.toast-container');
  const toasts = () =>
    Array.from(document.querySelectorAll<HTMLElement>('.toast-container .toast'));

  afterEach(() => document.querySelector('bs-toaster')?.remove());

  it('adds a container and shows a toast with a title', async () => {
    const toaster = TestBed.inject(BsToaster);
    const ref = toaster.show({ title: 'Saved', body: 'All good', theme: 'success' });
    await vi.waitFor(() => expect(toasts()[0]?.classList).toContain('show'));
    const toast = toasts()[0];
    expect(container()!.classList).toContain('position-fixed');
    expect(container()!.classList).toContain('bottom-0');
    expect(toast.classList).toContain('theme-success');
    await vi.waitFor(() =>
      expect(document.querySelector('[aria-live="polite"]')!.textContent).toContain('All good'),
    );
    expect(toast.querySelector('.toast-header strong')!.textContent).toBe('Saved');
    expect(toast.querySelector('.toast-body')!.textContent.trim()).toBe('All good');
    ref.hide();
    await ref.afterHidden;
    await vi.waitFor(() => expect(toasts().length).toBe(0));
  });

  describe('icon', () => {
    beforeEach(() => {
      TestBed.inject(BsIconRegistry).register('test', {
        icons: {
          warning:
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0h16v16H0z"/></svg>',
        },
      });
    });

    it('shows no icon by default', async () => {
      const toaster = TestBed.inject(BsToaster);
      toaster.show({ title: 'Saved', body: 'All good', autohide: false });
      await vi.waitFor(() => expect(toasts().length).toBe(1));
      expect(toasts()[0].querySelector('bs-icon')).toBeNull();
    });

    it('shows the icon before the title in the header', async () => {
      const toaster = TestBed.inject(BsToaster);
      toaster.show({
        title: 'Warning',
        body: 'Careful',
        icon: 'warning',
        iconLibrary: 'test',
        autohide: false,
      });
      await vi.waitFor(() => expect(toasts()[0]?.querySelector('bs-icon svg')).toBeTruthy());
      const header = toasts()[0].querySelector('.toast-header')!;
      const icon = header.firstElementChild!;
      expect(icon.tagName).toBe('BS-ICON');
      expect(icon.nextElementSibling!.textContent).toBe('Warning');
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(toasts()[0].querySelector('.toast-body')!.textContent.trim()).toBe('Careful');
    });

    it('gives the icon an accessible name with iconLabel', async () => {
      const toaster = TestBed.inject(BsToaster);
      toaster.show({
        title: 'Warning',
        body: 'Careful',
        icon: 'warning',
        iconLibrary: 'test',
        iconLabel: 'Warning:',
        autohide: false,
      });
      await vi.waitFor(() => expect(toasts().length).toBe(1));
      const icon = toasts()[0].querySelector('bs-icon')!;
      expect(icon.getAttribute('role')).toBe('img');
      expect(icon.getAttribute('aria-label')).toBe('Warning:');
      await vi.waitFor(() =>
        expect(document.querySelector('[aria-live="polite"]')!.textContent).toMatch(
          /^Warning: Warning\s+Careful/,
        ),
      );
    });

    it('shows the icon before the body of a toast without a title', async () => {
      const host = TestBed.createComponent(Host);
      await host.whenStable();
      const toaster = TestBed.inject(BsToaster);
      toaster.show({
        body: host.componentInstance.tpl(),
        icon: 'warning',
        iconLibrary: 'test',
        autohide: false,
      });
      await vi.waitFor(() => expect(toasts()[0]?.querySelector('bs-icon svg')).toBeTruthy());
      const body = toasts()[0].querySelector('.toast-body')!;
      expect(body.classList).toContain('d-flex');
      const wrapper = body.firstElementChild!;
      expect(wrapper.classList).toContain('toast-icon');
      expect(wrapper.nextElementSibling!.querySelector('button')!.textContent).toBe('Undo');
    });
  });

  it('removes a toast closed from its close button', async () => {
    const toaster = TestBed.inject(BsToaster);
    const ref = toaster.show({ body: 'Bye', live: 'assertive', autohide: false });
    await vi.waitFor(() => expect(toasts().length).toBe(1));
    await vi.waitFor(() =>
      expect(document.querySelector('[aria-live="assertive"]')!.textContent).toBe('Bye'),
    );
    toasts()[0].querySelector<HTMLButtonElement>('.btn-close')!.click();
    await ref.afterHidden;
    await vi.waitFor(() => expect(toasts().length).toBe(0));
  });

  it('hides on its own after the delay', async () => {
    const toaster = TestBed.inject(BsToaster);
    const ref = toaster.show({ body: 'Quick', delay: 20 });
    // Without Bootstrap's CSS the toast renders under the test runner's pointer,
    // which would pause it.
    document.querySelector<HTMLElement>('bs-toaster')!.style.cssText =
      'position: fixed; top: -1000px';
    await ref.afterHidden;
    await vi.waitFor(() => expect(toasts().length).toBe(0));
  });

  it('renders a template body with the toast as context', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const toaster = TestBed.inject(BsToaster);
    toaster.setPlacement('top-center');
    const ref = toaster.show({ body: fixture.componentInstance.tpl(), autohide: false });
    await vi.waitFor(() => expect(toasts().length).toBe(1));
    expect(container()!.classList).toContain('translate-middle-x');
    toasts()[0].querySelector<HTMLButtonElement>('.toast-body button')!.click();
    await ref.afterHidden;
  });

  it('clears every toast', async () => {
    const toaster = TestBed.inject(BsToaster);
    const a = toaster.show({ body: 'A', autohide: false });
    const b = toaster.show({ body: 'B', autohide: false });
    await vi.waitFor(() => expect(toasts().length).toBe(2));
    toaster.clear();
    await Promise.all([a.afterHidden, b.afterHidden]);
  });

  it('never opens a toast hidden right after it was shown', async () => {
    const toaster = TestBed.inject(BsToaster);
    const ref = toaster.show({ body: 'Gone', autohide: false });
    ref.hide();
    await ref.afterHidden;
    await vi.waitFor(() => expect(toasts().length).toBe(0));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(toasts().length).toBe(0);
  });

  it('clears toasts shown in the same tick', async () => {
    const toaster = TestBed.inject(BsToaster);
    const a = toaster.show({ body: 'A', autohide: false });
    toaster.clear();
    await a.afterHidden;
    await vi.waitFor(() => expect(toasts().length).toBe(0));
  });
  it('removes a toast hidden after it opened but before it rendered', async () => {
    const toaster = TestBed.inject(BsToaster);
    const ref = toaster.show({ body: 'Blink', autohide: false });
    // The toaster opens the toast in a timeout; run right after it, before rendering.
    await new Promise((resolve) => setTimeout(resolve));
    ref.hide();
    // A toast that never settles fails the test by timing out.
    await ref.afterHidden;
    await vi.waitFor(() => expect(toasts().length).toBe(0));
  });

  it('shows toasts inside an open modal dialog, and moves them back when it closes', async () => {
    const toaster = TestBed.inject(BsToaster);
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    dialog.showModal();
    try {
      const ref = toaster.show({ body: 'Inside', autohide: false });
      await vi.waitFor(() => expect(toasts()[0]?.classList).toContain('show'));
      expect(container()!.parentElement).toBe(dialog);

      dialog.close();
      await vi.waitFor(() => expect(container()!.parentElement).toBe(document.body));

      dialog.showModal();
      await vi.waitFor(() => expect(container()!.parentElement).toBe(dialog));
      ref.hide();
      await ref.afterHidden;
    } finally {
      dialog.remove();
    }
  });
});

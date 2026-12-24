import { Component, ErrorHandler, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { BsToaster } from 'bootstrap-ng/toast';
import { BsDialog, BsDialogClose } from './dialog';
import type { BsBeforeClose } from './dialog-base';

@Component({
  imports: [BsDialog, BsDialogClose],
  template: `
    <dialog
      bsDialog
      #d="bsDialog"
      [(open)]="open"
      [backdrop]="backdrop()"
      [keyboard]="keyboard()"
      [modal]="modal()"
      [style.transition]="transition()"
      (shown)="shown = shown + 1"
      (hidden)="hidden = hidden + 1"
      (dismissed)="dismissed = $event">
      <div class="dialog-body">Body</div>
      <button type="button" class="handles-escape" (keydown.escape)="$event.preventDefault()">
        Menu
      </button>
      <button type="button" bsDialogClose>Close</button>
      <input type="file" />
    </dialog>
  `,
})
class Host {
  readonly open = signal(false);
  readonly backdrop = signal<boolean | 'static'>(true);
  readonly keyboard = signal(true);
  readonly modal = signal(true);
  readonly transition = signal<string | null>(null);
  shown = 0;
  hidden = 0;
  dismissed: string | null = null;
}

@Component({
  imports: [BsDialog],
  template: `
    <dialog bsDialog [(open)]="outerOpen" keyboard="false" (dismissed)="outerDismissed = true">
      <dialog bsDialog [(open)]="innerOpen">
        <button type="button">Inner</button>
      </dialog>
    </dialog>
  `,
})
class NestedHost {
  readonly outerOpen = signal(false);
  readonly innerOpen = signal(false);
  outerDismissed = false;
}

describe('BsDialog', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    return { fixture, host: fixture.componentInstance, dialog };
  }

  afterEach(() => document.documentElement.classList.remove('dialog-open'));

  it('opens as a modal and locks page scroll', async () => {
    const { fixture, host, dialog } = await setup();
    expect(dialog.classList).toContain('dialog');
    host.open.set(true);
    await fixture.whenStable();
    expect(dialog.open).toBe(true);
    expect(dialog.matches(':modal')).toBe(true);
    expect(document.documentElement.classList).toContain('dialog-open');
  });

  it('stays open when it is reopened before the browser sends its close event', async () => {
    const { fixture, host, dialog } = await setup();
    const directive = fixture.debugElement.query(By.directive(BsDialog)).injector.get(BsDialog);
    directive.show();
    await fixture.whenStable();
    // Capturing listeners run before the dialog's own, so it reopens just in time.
    const reopened = new Promise<void>((resolve) => {
      const reopen = () => {
        directive.show();
        resolve();
      };
      document.addEventListener('close', reopen, { capture: true, once: true });
    });
    directive.hide();
    await reopened;
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(dialog.open).toBe(true);
  });

  it('opens inline when modal is false', async () => {
    const { fixture, host, dialog } = await setup();
    host.modal.set(false);
    host.open.set(true);
    await fixture.whenStable();
    expect(dialog.open).toBe(true);
    expect(dialog.matches(':modal')).toBe(false);
    expect(dialog.classList).toContain('dialog-nonmodal');
  });

  it('closes from a bsDialogClose element', async () => {
    const { fixture, host, dialog } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    (dialog.querySelector('[bsDialogClose]') as HTMLButtonElement).click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(host.hidden).toBe(1));
    expect(dialog.open).toBe(false);
    expect(host.open()).toBe(false);
    expect(document.documentElement.classList).not.toContain('dialog-open');
  });

  it('closes on Escape unless keyboard is false', async () => {
    const { fixture, host, dialog } = await setup();
    host.keyboard.set(false);
    host.open.set(true);
    await fixture.whenStable();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(host.open()).toBe(true);

    host.keyboard.set(true);
    await fixture.whenStable();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    expect(host.dismissed).toBe('escape');
  });

  it('stays open when a file picker inside it is cancelled', async () => {
    const { fixture, host, dialog } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    // Browsers fire a bubbling `cancel` at a file input whose picker is dismissed.
    const cancel = new Event('cancel', { bubbles: true, cancelable: true });
    dialog.querySelector('input[type="file"]')!.dispatchEvent(cancel);
    await fixture.whenStable();
    expect(cancel.defaultPrevented).toBe(false);
    expect(dialog.open).toBe(true);
    expect(host.open()).toBe(true);
    expect(host.dismissed).toBeNull();
  });

  it('stays open on repeated real Escape presses when keyboard is false', async () => {
    const { fixture, host, dialog } = await setup();
    host.keyboard.set(false);
    host.open.set(true);
    await fixture.whenStable();
    for (let i = 0; i < 3; i++) {
      // A real key press, because synthetic events skip the browser's close request handling.
      // eslint-disable-next-line @angular-eslint/no-experimental -- Vitest's API, not Angular's
      await userEvent.keyboard('{Escape}');
      await fixture.whenStable();
    }
    expect(dialog.open).toBe(true);
    expect(host.open()).toBe(true);
  });

  it('closes on backdrop click unless the backdrop is static', async () => {
    const { fixture, host, dialog } = await setup();
    host.backdrop.set('static');
    host.open.set(true);
    await fixture.whenStable();
    dialog.click();
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(dialog.classList).toContain('dialog-static');

    host.backdrop.set(true);
    await fixture.whenStable();
    (dialog.querySelector('.dialog-body') as HTMLElement).click();
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    dialog.click();
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    expect(host.dismissed).toBe('backdrop');
  });

  it('closes an inline dialog on Escape unless keyboard is false', async () => {
    const { fixture, host, dialog } = await setup();
    host.modal.set(false);
    host.keyboard.set(false);
    host.open.set(true);
    await fixture.whenStable();
    const escape = () => {
      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      dialog.querySelector('.dialog-body')!.dispatchEvent(event);
      return event;
    };
    expect(escape().defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    // Only modal dialogs bounce.
    expect(dialog.classList).not.toContain('dialog-static');

    host.keyboard.set(true);
    await fixture.whenStable();
    expect(escape().defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    expect(host.dismissed).toBe('escape');
  });

  it('ignores clicks on an inline dialog and on the backdrop when it is false', async () => {
    const { fixture, host, dialog } = await setup();
    host.modal.set(false);
    host.open.set(true);
    await fixture.whenStable();
    dialog.click();
    await fixture.whenStable();
    expect(host.open()).toBe(true);

    host.open.set(false);
    await vi.waitFor(() => expect(dialog.open).toBe(false));
    host.modal.set(true);
    host.backdrop.set(false);
    host.open.set(true);
    await fixture.whenStable();
    expect(dialog.matches(':modal')).toBe(true);
    dialog.click();
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(dialog.classList).not.toContain('dialog-static');
    expect(host.dismissed).toBeNull();
  });

  it('removes the inline class when an inline dialog closes on its own', async () => {
    const { fixture, host, dialog } = await setup();
    host.modal.set(false);
    host.open.set(true);
    await fixture.whenStable();
    expect(dialog.classList).toContain('dialog-nonmodal');
    dialog.close();
    await vi.waitFor(() => expect(host.open()).toBe(false));
    expect(dialog.classList).not.toContain('dialog-nonmodal');
    expect(host.hidden).toBe(1);
  });

  it('opens and closes from its API', async () => {
    const { fixture, host, dialog } = await setup();
    const api = fixture.debugElement.children[0].injector.get(BsDialog);
    api.show();
    await fixture.whenStable();
    expect(dialog.open).toBe(true);
    expect(host.open()).toBe(true);
    api.show();
    api.toggle();
    await fixture.whenStable();
    expect(host.open()).toBe(false);
    await vi.waitFor(() => expect(dialog.open).toBe(false));
  });

  it('syncs state when the native dialog closes on its own', async () => {
    const { fixture, host, dialog } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    dialog.close();
    await vi.waitFor(() => expect(host.open()).toBe(false));
    expect(host.hidden).toBe(1);
  });

  it('stays open when reopened during its exit transition', async () => {
    const { fixture, host, dialog } = await setup();
    host.transition.set('opacity 0.2s');
    host.open.set(true);
    await fixture.whenStable();
    await vi.waitFor(() => expect(host.shown).toBe(1));
    host.open.set(false);
    await fixture.whenStable();
    host.open.set(true);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(dialog.open).toBe(true);
    expect(dialog.matches(':modal')).toBe(true);
    expect(dialog.classList).not.toContain('hiding');
    expect(document.documentElement.classList).toContain('dialog-open');
    expect(host.hidden).toBe(0);
  });

  it('keeps an inline dialog styled when reopened during its exit transition', async () => {
    const { fixture, host, dialog } = await setup();
    host.transition.set('opacity 0.2s');
    host.modal.set(false);
    host.open.set(true);
    await fixture.whenStable();
    host.open.set(false);
    await fixture.whenStable();
    host.open.set(true);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(dialog.open).toBe(true);
    expect(dialog.classList).toContain('dialog-nonmodal');
    expect(host.hidden).toBe(0);

    host.open.set(false);
    await fixture.whenStable();
    await vi.waitFor(() => expect(host.hidden).toBe(1));
    expect(dialog.open).toBe(false);
  });

  it('does not emit shown when hidden before its enter transition ends', async () => {
    const { fixture, host, dialog } = await setup();
    host.transition.set('opacity 0.2s');
    host.open.set(true);
    await fixture.whenStable();
    host.open.set(false);
    await fixture.whenStable();
    await vi.waitFor(() => expect(host.hidden).toBe(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(dialog.open).toBe(false);
    expect(host.shown).toBe(0);
  });

  it('ignores a click that starts inside the dialog and ends on the backdrop', async () => {
    const { fixture, host, dialog } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    const body = dialog.querySelector('.dialog-body') as HTMLElement;
    body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.click();
    await fixture.whenStable();
    expect(host.open()).toBe(true);

    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    dialog.click();
    await fixture.whenStable();
    expect(host.open()).toBe(false);
  });

  it('closes the dialog when destroyed', async () => {
    const { fixture, host, dialog } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    fixture.destroy();
    expect(dialog.open).toBe(false);
    expect(document.documentElement.classList).not.toContain('dialog-open');
  });

  it('ignores an Escape that content inside the dialog already handled', async () => {
    const { fixture, host, dialog } = await setup();
    host.modal.set(false);
    host.open.set(true);
    await fixture.whenStable();
    const button = dialog.querySelector<HTMLButtonElement>('.handles-escape')!;
    button.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    expect(host.open()).toBe(true);
    expect(dialog.open).toBe(true);
    expect(host.dismissed).toBeNull();
  });

  it('leaves an Escape from a nested dialog to that dialog', async () => {
    const fixture = TestBed.createComponent(NestedHost);
    const host = fixture.componentInstance;
    host.outerOpen.set(true);
    await fixture.whenStable();
    host.innerOpen.set(true);
    await fixture.whenStable();
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fixture.nativeElement.querySelector('dialog dialog button').dispatchEvent(event);
    await fixture.whenStable();
    expect(event.defaultPrevented).toBe(false);
    expect(host.outerDismissed).toBe(false);
    const outer: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    expect(outer.classList).not.toContain('dialog-static');
  });

  it('does not emit hidden after it is destroyed during its exit transition', async () => {
    const warn = vi.spyOn(console, 'warn');
    const { fixture, host } = await setup();
    host.transition.set('opacity 0.2s');
    host.open.set(true);
    await fixture.whenStable();
    host.open.set(false);
    await fixture.whenStable();
    fixture.destroy();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('BsDialog with a static open attribute', () => {
  @Component({
    imports: [BsDialog],
    template: `
      @if (shown()) {
        <dialog bsDialog open aria-label="Static"><p>Content</p></dialog>
      }
    `,
  })
  class StaticHost {
    readonly shown = signal(true);
  }

  afterEach(() => document.documentElement.classList.remove('dialog-open'));

  it('opens as a modal, and leaves toasts on the page when it is removed', async () => {
    const fixture = TestBed.createComponent(StaticHost);
    document.body.append(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    expect(dialog.matches(':modal')).toBe(true);

    const toaster = TestBed.inject(BsToaster);
    const ref = toaster.show({ body: 'Saved', autohide: false });
    const container = () => document.querySelector<HTMLElement>('.toast-container');
    await vi.waitFor(() => expect(container()?.parentElement).toBe(dialog));

    // Removed while open, before its `close` event can fire.
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect(container()!.parentElement).toBe(document.body);
    ref.hide();
    await ref.afterHidden;
  });
});

describe('BsDialog closing', () => {
  @Component({
    imports: [BsDialog, BsDialogClose],
    template: `
      <dialog
        bsDialog
        #d="bsDialog"
        aria-label="Guarded"
        [(open)]="open"
        [backdrop]="backdrop()"
        [keyboard]="keyboard()"
        [beforeClose]="guard()"
        (dismissed)="events.push('dismissed ' + $event)"
        (closePrevented)="events.push('prevented ' + $event)">
        <button type="button" bsDialogClose>Close</button>
      </dialog>
    `,
  })
  class GuardHost {
    readonly open = signal(true);
    readonly backdrop = signal<boolean | 'static'>(true);
    readonly keyboard = signal(true);
    readonly guard = signal<BsBeforeClose | null>(null);
    readonly events: string[] = [];
  }

  async function setup() {
    const fixture = TestBed.createComponent(GuardHost);
    await fixture.whenStable();
    const element: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    const dialog = fixture.debugElement.query(By.directive(BsDialog)).injector.get(BsDialog);
    const cancel = () => element.dispatchEvent(new Event('cancel', { cancelable: true }));
    return { fixture, host: fixture.componentInstance, element, dialog, cancel };
  }

  afterEach(() => document.documentElement.classList.remove('dialog-open'));

  it('stays open while `beforeClose` returns false', async () => {
    const { host, element, dialog, cancel } = await setup();
    const guard = vi.fn(() => false);
    host.guard.set(guard);
    await vi.waitFor(() => expect(dialog.beforeClose()).toBe(guard));

    element.querySelector('button')!.click();
    element.click();
    cancel();
    dialog.hide();
    dialog.toggle();
    expect(guard).toHaveBeenCalledTimes(5);
    expect(host.open()).toBe(true);
    expect(host.events).toEqual([]);

    guard.mockReturnValue(true);
    cancel();
    expect(host.open()).toBe(false);
    expect(host.events).toEqual(['dismissed escape']);
    dialog.toggle();
    expect(host.open()).toBe(true);
  });

  it('keeps asking on repeated Escape presses', async () => {
    const { fixture, host, element } = await setup();
    const guard = vi.fn(() => false);
    host.guard.set(guard);
    await fixture.whenStable();
    element.querySelector('button')!.focus();
    for (let press = 0; press < 3; press++) {
      // eslint-disable-next-line @angular-eslint/no-experimental -- real key presses, see above
      await userEvent.keyboard('{Escape}');
    }
    expect(guard).toHaveBeenCalledTimes(3);
    expect(element.open).toBe(true);
  });

  it('waits for a promise from `beforeClose`, asking once', async () => {
    const { fixture, host, element, dialog } = await setup();
    let answer!: (close: boolean) => void;
    const guard = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    host.guard.set(guard);
    await fixture.whenStable();

    dialog.hide();
    dialog.hide();
    expect(guard).toHaveBeenCalledTimes(1);
    answer(false);
    await new Promise((resolve) => setTimeout(resolve));
    expect(host.open()).toBe(true);

    element.click();
    expect(guard).toHaveBeenCalledTimes(2);
    expect(host.open()).toBe(true);
    answer(true);
    await vi.waitFor(() => expect(host.open()).toBe(false));
    expect(host.events).toEqual(['dismissed backdrop']);
  });

  it('ignores a late answer after it was closed and opened again', async () => {
    const { fixture, host, dialog } = await setup();
    let answer!: (close: boolean) => void;
    host.guard.set(() => new Promise<boolean>((resolve) => (answer = resolve)));
    await fixture.whenStable();
    dialog.hide();

    // Setting `open` closes it without asking.
    host.open.set(false);
    await fixture.whenStable();
    host.open.set(true);
    await fixture.whenStable();
    answer(true);
    await new Promise((resolve) => setTimeout(resolve));
    expect(host.open()).toBe(true);
  });

  it('ignores a late answer after a form closed it and it was opened again', async () => {
    const { fixture, host, element, dialog } = await setup();
    let answer!: (close: boolean) => void;
    host.guard.set(() => new Promise<boolean>((resolve) => (answer = resolve)));
    await fixture.whenStable();
    dialog.hide();

    // What `<form method="dialog">` does.
    element.close();
    await vi.waitFor(() => expect(host.open()).toBe(false));
    dialog.show();
    await fixture.whenStable();
    answer(true);
    await new Promise((resolve) => setTimeout(resolve));
    expect(host.open()).toBe(true);
  });

  it('stays open and reports the error when `beforeClose` rejects', async () => {
    const { fixture, host, dialog } = await setup();
    const handleError = vi
      .spyOn(TestBed.inject(ErrorHandler), 'handleError')
      .mockReturnValue(undefined);
    const error = new Error('Could not check');
    const guard = vi.fn(() => Promise.reject<boolean>(error));
    host.guard.set(guard);
    await fixture.whenStable();
    dialog.hide();
    await vi.waitFor(() => expect(handleError).toHaveBeenCalledWith(error));
    expect(host.open()).toBe(true);
    dialog.hide();
    expect(guard).toHaveBeenCalledTimes(2);
  });

  it('emits closePrevented when Escape or a static backdrop is blocked', async () => {
    const { fixture, host, element, cancel } = await setup();
    host.backdrop.set('static');
    host.keyboard.set(false);
    await fixture.whenStable();
    element.click();
    cancel();
    expect(host.events).toEqual(['prevented backdrop', 'prevented escape']);
    expect(host.open()).toBe(true);
  });
});

import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  Provider,
  signal,
} from '@angular/core';
import { BsIcon } from 'bootstrap-ng/icon';
import {
  adjacentTabbable,
  BsTheme,
  configToken,
  provideConfig,
  themeClass,
  waitForTransition,
} from 'bootstrap-ng/util';

/**
 * ARIA role of an alert. `'alert'` is read out at once and interrupts the user, `'status'`
 * is read out politely when the user is idle, `'note'` is not announced, and `null` sets no role.
 */
export type BsAlertRole = 'alert' | 'status' | 'note' | null;

/** Defaults for the inputs of alerts. Inputs set on a component win over them. */
export interface BsAlertConfig {
  /** Shows a close button that dismisses the alert. */
  dismissible: boolean;
  /** Accessible label of the close button. */
  closeLabel: string;
  /** Fades the alert out when it closes. */
  animation: boolean;
  /** ARIA role of the alert. */
  role: BsAlertRole;
}

/** The defaults set with `provideBsAlertConfig()`. */
export const BS_ALERT_CONFIG = configToken<BsAlertConfig>('BS_ALERT_CONFIG');

/**
 * Sets defaults for the inputs of alerts, for the whole app in `bootstrapApplication()`,
 * or for part of it in a component's `providers`.
 *
 * ```ts
 * providers: [provideBsAlertConfig({ closeLabel: 'Fermer' })]
 * ```
 */
export function provideBsAlertConfig(config: Partial<BsAlertConfig>): Provider {
  return provideConfig(BS_ALERT_CONFIG, config);
}

/**
 * Contextual feedback message. It has `role="alert"`, so screen readers read it out when
 * it appears; set `role` to `'status'` for a less urgent message, or to `'note'` or `null`
 * for an alert that is on the page when it loads. Set `icon` to show an icon from `bs-icon`
 * before the message.
 *
 * ```html
 * <div bsAlert theme="success" icon="check-circle-fill" dismissible (closed)="onClosed()">
 *   <p>Saved!</p>
 * </div>
 * ```
 */
@Component({
  selector: '[bsAlert]',
  exportAs: 'bsAlert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BsIcon],
  template: `
    @if (icon(); as icon) {
      <span class="alert-icon d-flex align-items-center flex-shrink-0">
        <bs-icon [name]="icon" [library]="iconLibrary()" [label]="iconLabel()" />
      </span>
    }
    <ng-content />
    @if (dismissible()) {
      <button
        type="button"
        class="btn-close ms-auto"
        [attr.aria-label]="closeLabel()"
        (click)="close()"></button>
    }
  `,
  // Keeps the icon centered on the first line of text, however many lines the message has.
  styles: `
    .alert-icon {
      block-size: 1lh;
    }
  `,
  host: {
    class: 'alert',
    '[attr.role]': 'role()',
    '[class]': 'themeClass()',
    '[class.alert-instant]': '!animation()',
    '[class.hiding]': 'hiding()',
    '[hidden]': 'isClosed()',
  },
})
export class BsAlert {
  private readonly config = inject(BS_ALERT_CONFIG);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Theme color of the alert. */
  readonly theme = input<BsTheme | null>(null);
  /** Shows a close button that dismisses the alert. */
  readonly dismissible = input(this.config.dismissible ?? false, { transform: booleanAttribute });
  /** Accessible label of the close button. */
  readonly closeLabel = input(this.config.closeLabel ?? 'Close');
  /** Fades the alert out when it closes. */
  readonly animation = input(this.config.animation ?? true, { transform: booleanAttribute });
  /**
   * ARIA role of the alert. Keep `'alert'` for urgent messages that appear while the page is
   * in use; use `'status'` for less urgent ones, and `'note'` or `null` for alerts that are on
   * the page when it loads, so screen readers don't interrupt the user.
   */
  readonly role = input<BsAlertRole>(this.config.role === undefined ? 'alert' : this.config.role);
  /** Name of an icon to show before the message, such as `exclamation-triangle-fill`. */
  readonly icon = input<string | null>(null);
  /** Library of the icon. Defaults to the icon registry's default library. */
  readonly iconLibrary = input<string | null>(null);
  /**
   * Accessible name of the icon, such as `'Warning:'`. Without it the icon is decorative
   * and hidden from screen readers.
   */
  readonly iconLabel = input<string | null>(null);

  /** Emits when the alert starts to close. */
  readonly closing = output();
  /** Emits after the alert is closed and its transition has finished. */
  readonly closed = output();

  protected readonly hiding = signal(false);
  /** True after the alert has been closed. */
  readonly isClosed = signal(false);

  protected readonly themeClass = computed(() => themeClass(this.theme()));

  /**
   * Closes the alert. The element stays in the DOM with the `hidden` attribute. When
   * focus is inside the alert, such as on its close button, it moves to the next control
   * on the page (or the previous one at the end), so keyboard users keep their place.
   */
  async close(): Promise<void> {
    if (this.hiding() || this.isClosed()) {
      return;
    }
    if (this.element.contains(this.element.ownerDocument.activeElement)) {
      (adjacentTabbable(this.element) ?? adjacentTabbable(this.element, true))?.focus();
    }

    this.closing.emit();
    this.hiding.set(true);
    // Let the `.hiding` class apply before the transition duration is read.
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await waitForTransition(this.element);
    this.hiding.set(false);
    this.isClosed.set(true);
    this.closed.emit();
  }
}

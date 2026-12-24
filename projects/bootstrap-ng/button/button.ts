import {
  booleanAttribute,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  model,
  Renderer2,
} from '@angular/core';
import { BsTheme, themeClass } from 'bootstrap-ng/util';

export type BsButtonVariant = 'solid' | 'outline' | 'subtle' | 'text' | 'link' | 'base';
export type BsButtonSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * Applies Bootstrap button styles to a `<button>`, `<a>` or `<input>`.
 *
 * ```html
 * <button type="button" bsButton theme="primary">Save</button>
 * <button type="button" bsButton="outline" theme="secondary" size="sm">Cancel</button>
 * <button type="button" bsButton [(pressed)]="bold">Bold</button>
 * ```
 */
@Directive({
  selector: 'button[bsButton], a[bsButton], input[bsButton]',
  host: {
    '[class]': 'classes()',
    '[class.btn-icon]': 'icon()',
    '[class.btn-styled]': 'styled()',
    '(click)': 'onClick()',
  },
})
export class BsButton {
  /** Visual style of the button. An empty value means `solid`. */
  readonly variant = input<BsButtonVariant, BsButtonVariant | ''>('solid', {
    alias: 'bsButton',
    transform: (value) => value || 'solid',
  });
  /** Theme color of the button. */
  readonly theme = input<BsTheme | null>(null);
  /** Size of the button. */
  readonly size = input<BsButtonSize>('md');
  /** Makes a square button for a single icon. Give it an `aria-label`. */
  readonly icon = input(false, { transform: booleanAttribute });
  /** Adds a gradient and shadow to solid buttons. */
  readonly styled = input(false, { transform: booleanAttribute });

  /**
   * Makes a toggle button, which each click presses or releases, for `true` and `false`.
   * Supports `[(pressed)]`. Use it on a `<button>`, so screen readers announce the state.
   */
  readonly pressed = model<boolean | null>(null);

  protected readonly classes = computed(() => {
    const variant = this.variant();
    const size = this.size();
    return [
      variant === 'base' ? 'btn' : variant === 'link' ? 'btn btn-link' : `btn-${variant}`,
      themeClass(this.theme()),
      size === 'md' ? '' : `btn-${size}`,
      this.pressed() ? 'active' : '',
    ]
      .filter(Boolean)
      .join(' ');
  });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    let toggles = false;
    // Not a host binding, which would remove an `aria-pressed` set by the app or `bsToggler`.
    effect(() => {
      const pressed = this.pressed();
      if (pressed !== null) {
        renderer.setAttribute(element, 'aria-pressed', String(pressed));
      } else if (toggles) {
        renderer.removeAttribute(element, 'aria-pressed');
      }
      toggles = pressed !== null;
    });
  }

  protected onClick(): void {
    const pressed = this.pressed();
    if (pressed !== null) {
      this.pressed.set(!pressed);
    }
  }
}

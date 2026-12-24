import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { openFromHash, uniqueId, waitForTransition } from 'bootstrap-ng/util';

/** The rendered collapses, to find the others with the same `parent`. */
const rendered = new Set<BsCollapse>();

/**
 * Shows and hides content. Bootstrap 6 animates the size in CSS, so the directive
 * only toggles the `.show` class.
 *
 * ```html
 * <button bsButton [bsCollapseToggle]="details">Toggle</button>
 * <div bsCollapse #details="bsCollapse">…</div>
 * ```
 */
@Directive({
  selector: '[bsCollapse]',
  exportAs: 'bsCollapse',
  host: {
    class: 'collapse',
    '[class.show]': 'isOpen()',
    '[class.collapse-horizontal]': 'horizontal()',
    '[id]': 'id()',
    '[style.transition]': 'firstFrame() ? "none" : null',
  },
})
export class BsCollapse {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);

  /** Whether the content is open. Supports two-way binding with `[(open)]`. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- `open` state pattern, see AGENTS.md
  readonly openInput = input(false, { alias: 'open', transform: booleanAttribute });
  /** Emits the new open state when it changes from inside the collapse. */
  readonly openChange = output<boolean>();
  private readonly openState = linkedSignal(() => this.openInput());
  /** Current open state. */
  readonly isOpen = this.openState.asReadonly();
  /** Animates the width instead of the height. */
  readonly horizontal = input(false, { transform: booleanAttribute });
  /** Element id, used for `aria-controls` on toggles. Generated when not set. */
  readonly id = input(uniqueId('bs-collapse'));
  /**
   * Groups collapses like an accordion: opening one closes the others with the same
   * `parent`, an element or a CSS selector. A selector finds the closest ancestor first.
   */
  readonly parent = input<HTMLElement | string | null>(null);
  /** Opens the content and scrolls to it when the URL's fragment (`#id`) is its `id`. */
  readonly hash = input(false, { transform: booleanAttribute });

  /** Emits after the content is shown and its transition has finished. */
  readonly shown = output();
  /** Emits after the content is hidden and its transition has finished. */
  readonly hidden = output();

  /**
   * Bootstrap's CSS animates an open collapse from zero size with `@starting-style`,
   * which also plays when it renders already open, such as on page load. Turn the
   * transition off until the first frame has painted.
   */
  protected readonly firstFrame = signal(true);

  constructor() {
    afterNextRender(() => {
      requestAnimationFrame(() => this.firstFrame.set(false));
      rendered.add(this);
    });
    inject(DestroyRef).onDestroy(() => rendered.delete(this));
    let renderedOpen: boolean | undefined;
    afterRenderEffect(() => {
      const open = this.isOpen();
      if (renderedOpen === undefined || renderedOpen === open) {
        renderedOpen = open;
        return;
      }
      renderedOpen = open;
      if (open) {
        untracked(() => this.closeSiblings());
      }
      void waitForTransition(this.element).then(() => {
        if (this.isOpen() === open) {
          (open ? this.shown : this.hidden).emit();
        }
      });
    });
    // After the effect above, so it sees a collapse that opens on load change from closed.
    openFromHash({
      enabled: this.hash,
      id: this.id,
      open: () => {
        this.show();
        return true;
      },
    });
  }

  show(): void {
    this.setOpen(true);
  }

  hide(): void {
    this.setOpen(false);
  }

  toggle(): void {
    this.setOpen(!this.isOpen());
  }

  private closeSiblings(): void {
    const parent = this.parentElement();
    if (!parent) {
      return;
    }
    for (const other of rendered) {
      if (other !== this && other.isOpen() && other.parentElement() === parent) {
        other.hide();
      }
    }
  }

  private parentElement(): Element | null {
    const parent = this.parent();
    return typeof parent === 'string'
      ? (this.element.closest(parent) ?? this.document.querySelector(parent))
      : parent;
  }

  private setOpen(open: boolean): void {
    if (this.openState() !== open) {
      this.openState.set(open);
      this.openChange.emit(open);
    }
  }
}

/**
 * Makes an element toggle a `bsCollapse`, and keeps `aria-expanded` and
 * `aria-controls` in sync.
 */
@Directive({
  selector: '[bsCollapseToggle]',
  host: {
    '[attr.aria-expanded]': 'target().isOpen()',
    '[attr.aria-controls]': 'target().id()',
    '[attr.role]': 'isButton ? null : "button"',
    '(click)': 'onClick($event)',
    '(keydown.space)': 'onSpace($event)',
  },
})
export class BsCollapseToggle {
  protected readonly isButton =
    (inject(ElementRef).nativeElement as HTMLElement).tagName === 'BUTTON';

  /** The collapse to toggle. */
  readonly target = input.required<BsCollapse>({ alias: 'bsCollapseToggle' });

  protected onClick(event: MouseEvent): void {
    if (!this.isButton) {
      event.preventDefault();
    }
    this.target().toggle();
  }

  /** Links don't activate on Space, but `role="button"` promises they do. */
  protected onSpace(event: Event): void {
    if (!this.isButton) {
      event.preventDefault();
      // Holding Space repeats keydown, but a button activates only once.
      if (!(event instanceof KeyboardEvent && event.repeat)) {
        this.target().toggle();
      }
    }
  }
}

/** The collapse directives, to add to `imports` together. */
export const BS_COLLAPSE = [BsCollapse, BsCollapseToggle] as const;

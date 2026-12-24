import {
  afterRenderEffect,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  Provider,
  signal,
} from '@angular/core';
import type { BsDialogConfig } from './dialog';
import { BsDialogBase, BsDialogClose } from './dialog-base';
import { BsBreakpoint, configToken, provideConfig, uniqueId } from 'bootstrap-ng/util';

/**
 * Defaults for the inputs of drawers, including those opened with `BsDialogService`.
 * Inputs and options set on a drawer win over them.
 */
export interface BsDrawerConfig extends BsDialogConfig {
  /** Edge the drawer slides in from. `start` and `end` follow the text direction. */
  placement: 'start' | 'end' | 'top' | 'bottom' | 'fullscreen';
  /** Keeps the page scrollable while the drawer is open. */
  scroll: boolean;
  /** Flush-to-edge sheet, for bottom sheets. */
  sheet: boolean;
}

/** The defaults set with `provideBsDrawerConfig()`. */
export const BS_DRAWER_CONFIG = configToken<BsDrawerConfig>('BS_DRAWER_CONFIG');

/**
 * Sets defaults for the inputs of drawers, for the whole app in `bootstrapApplication()`,
 * or for part of it in a component's `providers`.
 *
 * ```ts
 * providers: [provideBsDrawerConfig({ placement: 'end' })]
 * ```
 */
export function provideBsDrawerConfig(config: Partial<BsDrawerConfig>): Provider {
  return provideConfig(BS_DRAWER_CONFIG, config);
}

/**
 * Panel that slides in from an edge of the screen, built on the native `<dialog>`
 * element. Bootstrap 6's replacement for offcanvas, and the collapsing part of a
 * responsive navbar.
 *
 * ```html
 * <button bsButton [bsDrawerToggle]="drawer">Open</button>
 * <dialog bsDrawer #drawer="bsDrawer" aria-labelledby="drawer-title">
 *   <div class="drawer-header">
 *     <h5 class="drawer-title" id="drawer-title">Drawer</h5>
 *     <button bsCloseButton bsDrawerClose></button>
 *   </div>
 *   <div class="drawer-body">…</div>
 * </dialog>
 * ```
 */
@Directive({
  selector: 'dialog[bsDrawer]',
  exportAs: 'bsDrawer',
  providers: [{ provide: BsDialogBase, useExisting: BsDrawer }],
  host: {
    tabindex: '-1',
    '[class]': 'classes()',
    '[class.drawer-instant]': '!animation()',
    '[id]': 'id()',
  },
})
export class BsDrawer extends BsDialogBase {
  private readonly drawerConfig = inject(BS_DRAWER_CONFIG);

  /** Edge the drawer slides in from. `start` and `end` follow the text direction. */
  readonly placement = input<'start' | 'end' | 'top' | 'bottom' | 'fullscreen'>(
    this.drawerConfig.placement ?? 'start',
  );
  /**
   * Makes the drawer responsive: it is a drawer below this breakpoint and shows its
   * content inline from this breakpoint up. Uses Bootstrap's `.{breakpoint}:drawer` class.
   * While inline, it doesn't open.
   */
  readonly responsive = input<BsBreakpoint | null>(null);
  /**
   * Keeps the page scrollable while the drawer is open. Combine with
   * `[backdrop]="false"` to open it inline so the rest of the page stays interactive.
   */
  readonly scroll = input(this.drawerConfig.scroll ?? false, { transform: booleanAttribute });
  /**
   * Flush-to-edge sheet, with no inset, rounded bottom corners or shadow. Use it with
   * `placement="bottom"` for a mobile bottom sheet: full width on small screens, and
   * centered with a maximum width (`--bs-drawer-sheet-width`, 760px) from `lg` up.
   */
  readonly sheet = input(this.drawerConfig.sheet ?? false, { transform: booleanAttribute });
  /** Element id, used for `aria-controls` on toggles. Generated when not set. */
  readonly id = input(uniqueId('bs-drawer'));

  protected readonly prefix = 'drawer';
  protected readonly deferClose = false;

  protected injectConfig(): Partial<BsDrawerConfig> {
    return inject(BS_DRAWER_CONFIG);
  }

  /** Whether a `responsive` drawer is laid out inline at the current viewport width. */
  readonly isInline = signal(false);

  protected readonly classes = computed(() => {
    const breakpoint = this.responsive();
    const base = `${breakpoint ? `${breakpoint}:drawer` : 'drawer'} drawer-${this.placement()}`;
    return this.sheet() ? `${base} drawer-sheet` : base;
  });

  constructor() {
    super();
    // A responsive drawer that turns inline at a wider viewport (for example in a
    // navbar) should not stay open in the top layer.
    const view = this.document.defaultView;
    const onResize = () => {
      this.syncInline();
      if (this.element.open && getComputedStyle(this.element).position !== 'fixed') {
        this.setOpen(false);
      }
    };
    view?.addEventListener('resize', onResize);
    inject(DestroyRef).onDestroy(() => view?.removeEventListener('resize', onResize));
    afterRenderEffect(() => {
      this.classes();
      this.syncInline();
    });
  }

  /** A drawer laid out inline already shows its content, so it does not open. */
  protected override canOpen(): boolean {
    return !this.inlineNow();
  }

  /** Reads Bootstrap's `--bs-drawer-inline`, which is 1 where the layout is inline. */
  private inlineNow(): boolean {
    return (
      !!this.responsive() &&
      getComputedStyle(this.element).getPropertyValue('--bs-drawer-inline').trim() === '1'
    );
  }

  /** Updates `isInline` after a render or a resize. */
  private syncInline(): void {
    this.isInline.set(this.inlineNow());
  }

  protected isModal(): boolean {
    return this.backdrop() !== false || !this.scroll();
  }

  protected locksScroll(): boolean {
    return !this.scroll();
  }
}

/**
 * Makes an element open and close a `bsDrawer`, and keeps `aria-expanded` and
 * `aria-controls` in sync.
 */
@Directive({
  selector: '[bsDrawerToggle]',
  host: {
    '[attr.aria-expanded]': 'drawer().isOpen()',
    '[attr.aria-controls]': 'drawer().id()',
    '[attr.role]': 'isButton ? null : "button"',
    '(click)': 'onClick($event)',
    '(keydown.space)': 'onSpace($event)',
  },
})
export class BsDrawerToggle {
  protected readonly isButton =
    (inject(ElementRef).nativeElement as HTMLElement).tagName === 'BUTTON';

  /** The drawer to toggle. */
  readonly drawer = input.required<BsDrawer>({ alias: 'bsDrawerToggle' });

  protected onClick(event: MouseEvent): void {
    if (!this.isButton) {
      event.preventDefault();
    }
    this.drawer().toggle();
  }

  /** Links don't activate on Space, but `role="button"` promises they do. */
  protected onSpace(event: Event): void {
    if (!this.isButton) {
      event.preventDefault();
      // Holding Space repeats keydown, but a button activates only once.
      if (!(event instanceof KeyboardEvent && event.repeat)) {
        this.drawer().toggle();
      }
    }
  }
}

/** The drawer directives, to add to `imports` together. */
export const BS_DRAWER = [BsDrawer, BsDrawerToggle, BsDialogClose] as const;

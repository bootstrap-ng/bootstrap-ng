import {
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { BsBreakpoint, BsTheme, themeClass } from 'bootstrap-ng/util';

/**
 * List of items with Bootstrap's `.list-group` styles.
 *
 * ```html
 * <div bsListGroup>
 *   <a bsListGroupItem href="/inbox" active>Inbox</a>
 *   <a bsListGroupItem href="/sent">Sent</a>
 * </div>
 * ```
 */
@Directive({
  selector: '[bsListGroup]',
  host: {
    '[class]': 'classes()',
  },
})
export class BsListGroup {
  /** Removes the outer borders and rounded corners, for use inside a card. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** Numbers the items. Use it on an `<ol>`. */
  readonly numbered = input(false, { transform: booleanAttribute });
  /**
   * Lays the items out in a row: `true` always, or a breakpoint to start from. The
   * responsive variants use container queries, so wrap the list in `.contains-inline`.
   */
  readonly horizontal = input<boolean | BsBreakpoint | ''>(false);

  protected readonly classes = computed(() => {
    const horizontal = this.horizontal();
    return [
      'list-group',
      this.flush() ? 'list-group-flush' : '',
      this.numbered() ? 'list-group-numbered' : '',
      horizontal === true || horizontal === '' ? 'list-group-horizontal' : '',
      typeof horizontal === 'string' && horizontal ? `${horizontal}:list-group-horizontal` : '',
    ]
      .filter(Boolean)
      .join(' ');
  });
}

/**
 * Item of a `bsListGroup`. Links and buttons get the hover and focus styles of
 * `.list-group-item-action`.
 */
@Directive({
  selector: '[bsListGroupItem]',
  host: {
    class: 'list-group-item',
    '[class]': 'themeClass()',
    '[class.list-group-item-action]': 'isAction',
    '[class.active]': 'active()',
    '[class.disabled]': 'disabled()',
    '[attr.aria-current]': 'active() ? "true" : null',
    '[attr.aria-disabled]': 'disabled() && !isButton ? "true" : null',
    '[attr.disabled]': 'disabled() && isButton ? "" : null',
    '[attr.tabindex]': 'disabled() && !isButton && isAction ? "-1" : null',
  },
})
export class BsListGroupItem {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tag = this.element.tagName;
  protected readonly isButton = this.tag === 'BUTTON';
  protected readonly isAction = this.isButton || this.tag === 'A';

  /** Marks the item as the current selection. */
  readonly active = input(false, { transform: booleanAttribute });
  /** Disables the item. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Theme color of the item. */
  readonly theme = input<BsTheme | null>(null);

  protected readonly themeClass = computed(() => themeClass(this.theme()));

  constructor() {
    if (this.tag !== 'A') {
      return;
    }
    // CSS only stops pointer clicks on a disabled link. Clicks from the keyboard, a
    // screen reader or code still reach it, so stop them from navigating or reaching
    // `(click)` and `routerLink`. A capture listener on the link runs before those.
    const onClick = (event: Event) => {
      if (this.disabled()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.element.addEventListener('click', onClick, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      this.element.removeEventListener('click', onClick, { capture: true }),
    );
  }
}

/** The list group directives, to add to `imports` together. */
export const BS_LIST_GROUP = [BsListGroup, BsListGroupItem] as const;

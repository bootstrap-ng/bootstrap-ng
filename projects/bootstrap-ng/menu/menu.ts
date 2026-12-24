import {
  afterRenderEffect,
  booleanAttribute,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  OnDestroy,
  output,
  Provider,
  signal,
  untracked,
} from '@angular/core';
import {
  adjacentTabbable,
  autoPosition,
  containsFloating,
  BsResponsivePlacement,
  BsBoundary,
  BsOffset,
  BsPositionStrategy,
  BsVirtualElement,
  configToken,
  parseOffset,
  provideConfig,
  resolveContainer,
  tabbables,
  uniqueId,
  updatePosition,
  waitForTransition,
} from 'bootstrap-ng/util';

const ITEM_SELECTOR = '.menu-item:not(.disabled):not(:disabled)';

/**
 * How far the menu sits from its toggle: a distance in pixels, `[skidding, distance]`
 * like Bootstrap's `offset`, where skidding moves it along the toggle, or a function that
 * returns either.
 */
export type BsMenuOffset = BsOffset;

/**
 * What a menu is placed next to: its toggle, the toggle's parent, another element, or a
 * virtual element, such as `{ getBoundingClientRect: () => new DOMRect(x, y) }`.
 */
export type BsMenuReference = 'toggle' | 'parent' | HTMLElement | BsVirtualElement;

/** What opens a submenu: `'click'` (and keyboard), `'hover'` (and keyboard), or `'both'`. */
export type BsSubmenuTrigger = 'click' | 'hover' | 'both';

/** Keys other than Escape with Alt, Ctrl or Cmd, such as Alt+Left (Back), left to the browser. */
function isShortcut(event: KeyboardEvent): boolean {
  return (event.altKey || event.ctrlKey || event.metaKey) && event.key !== 'Escape';
}

/** Visible, enabled items of `menu`, leaving out the items of its submenus. */
function menuItems(menu: HTMLElement): HTMLElement[] {
  return Array.from(menu.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
    (item) => item.closest('.menu') === menu && item.getClientRects().length > 0,
  );
}

type FocusTarget = 'first' | 'last';

/** Defaults for the inputs of menus. Inputs set on a component win over them. */
export interface BsMenuConfig {
  /**
   * Where the menu appears next to its toggle. `start` and `end` follow the text direction.
   * Takes breakpoint prefixes, such as `bottom-start md:end-start`.
   */
  placement: BsResponsivePlacement;
  /** CSS position of the menu. `'fixed'` escapes ancestors with `overflow: hidden`. */
  strategy: BsPositionStrategy;
  /**
   * Which clicks close the menu: `true` any click, `'inside'` clicks in the menu,
   * `'outside'` clicks outside it, `false` none (use the toggle, Escape or `hide()`).
   */
  autoClose: boolean | 'inside' | 'outside';
  /** How far the menu sits from its toggle: pixels, `[skidding, distance]`, or a function. */
  offset: BsMenuOffset;
  /** What the menu has to stay inside of: `'clippingParents'` or an element. */
  boundary: BsBoundary;
  /** `'static'` leaves the position to CSS. */
  display: 'dynamic' | 'static';
  /**
   * Where the menu is attached while it is open: `false` leaves it in place, `true` or
   * `'body'` moves it to the end of `<body>`, and a CSS selector or element moves it there.
   */
  container: boolean | string | HTMLElement;
  /** What opens submenus: `'click'`, `'hover'` or `'both'`. Keyboard always works. */
  submenuTrigger: BsSubmenuTrigger;
  /** Milliseconds a hovered submenu stays open after the pointer leaves it. */
  submenuDelay: number;
  /** `false` opens submenus only on click and keyboard, like `submenuTrigger: 'click'`. */
  hover: boolean;
}

/** The defaults set with `provideBsMenuConfig()`. */
export const BS_MENU_CONFIG = configToken<BsMenuConfig>('BS_MENU_CONFIG');

/**
 * Sets defaults for the inputs of menus, for the whole app in `bootstrapApplication()`,
 * or for part of it in a component's `providers`.
 *
 * ```ts
 * providers: [provideBsMenuConfig({ autoClose: 'outside' })]
 * ```
 */
export function provideBsMenuConfig(config: Partial<BsMenuConfig>): Provider {
  return provideConfig(BS_MENU_CONFIG, config);
}

/**
 * Menu of actions or links, toggled by a `bsMenuToggle` button and positioned with
 * Floating UI. Bootstrap 6's replacement for dropdowns. Arrow keys, Home and End move
 * between `.menu-item` elements, and Escape closes the menu.
 *
 * ```html
 * <button bsButton [bsMenuToggle]="menu">Actions</button>
 * <div bsMenu #menu="bsMenu">
 *   <button class="menu-item" type="button">Edit</button>
 *   <button class="menu-item" type="button">Delete</button>
 * </div>
 * ```
 */
@Directive({
  selector: '[bsMenu]',
  exportAs: 'bsMenu',
  host: {
    class: 'menu',
    '[class.show]': 'isOpen()',
    '[id]': 'id()',
    '[attr.data-bs-display]': 'display() === "static" ? "static" : null',
    '(keydown)': 'onKeydown($event)',
  },
})
export class BsMenu implements OnDestroy {
  private readonly config = inject(BS_MENU_CONFIG);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);

  /** Whether the menu is open. Supports two-way binding with `[(open)]`. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- `open` state pattern, see AGENTS.md
  readonly openInput = input(false, { alias: 'open', transform: booleanAttribute });
  /** Emits the new open state when it changes from inside the menu. */
  readonly openChange = output<boolean>();
  private readonly openState = linkedSignal(() => this.openInput());
  /** Current open state. */
  readonly isOpen = this.openState.asReadonly();
  /**
   * Where the menu appears next to its toggle. `start` and `end` follow the text direction.
   * Takes breakpoint prefixes, such as `bottom-start md:end-start`.
   */
  readonly placement = input<BsResponsivePlacement>(this.config.placement ?? 'bottom-start');
  /** CSS position of the menu. `'fixed'` escapes ancestors with `overflow: hidden`. */
  readonly strategy = input<BsPositionStrategy>(this.config.strategy ?? 'absolute');
  /**
   * Which clicks close the menu: `true` any click, `'inside'` clicks in the menu,
   * `'outside'` clicks outside it, `false` none (use the toggle, Escape or `hide()`).
   */
  readonly autoClose = input<boolean | 'inside' | 'outside'>(this.config.autoClose ?? true);
  /**
   * How far the menu sits from its toggle: a distance in pixels, `[skidding, distance]`
   * where skidding moves it along the toggle, or a function that returns either. Takes `offset="0,8"` as an attribute too.
   */
  readonly offset = input<BsMenuOffset, BsMenuOffset | string>(this.config.offset ?? 2, {
    transform: parseOffset,
  });
  /** What the menu and its submenus have to stay inside of: `'clippingParents'` or an element. */
  readonly boundary = input<BsBoundary>(this.config.boundary ?? 'clippingParents');
  /**
   * What the menu is placed next to: its `'toggle'`, the toggle's `'parent'`, such as a
   * split button's group, another element, or an object with `getBoundingClientRect()`.
   */
  readonly reference = input<BsMenuReference>('toggle');
  /** `'static'` leaves the position to CSS, for example with `.position-static`. */
  readonly display = input<'dynamic' | 'static'>(this.config.display ?? 'dynamic');
  /**
   * Where the menu is attached while it is open, so an ancestor with `overflow: hidden`
   * can't clip it: `true` or `'body'` for the end of `<body>`, or a CSS selector or element.
   * `false` leaves it in place. It returns to its place once it has closed.
   */
  readonly container = input<boolean | string | HTMLElement>(this.config.container ?? false);
  /** What opens its submenus: `'click'`, `'hover'` or `'both'`. Keyboard always works. */
  readonly submenuTrigger = input<BsSubmenuTrigger>(this.config.submenuTrigger ?? 'both');
  /** Milliseconds a hovered submenu stays open after the pointer leaves it. */
  readonly submenuDelay = input(this.config.submenuDelay ?? 100, { transform: numberAttribute });
  /** Element id, used for `aria-controls` on the toggle. Generated when not set. */
  readonly id = input(uniqueId('bs-menu'));

  /** Emits after the menu is shown and its transition has finished. */
  readonly shown = output();
  /** Emits after the menu is hidden and its transition has finished. */
  readonly hidden = output();

  /** @internal Keeps the menu at least as wide as its toggle. Set by `bsComboboxMenu`. */
  matchWidth = false;

  private toggleElement: HTMLElement | null = null;
  private stopPositioning: (() => void) | undefined;
  private pendingFocus: FocusTarget | null = null;
  /** Marks the menu's place while it is moved to its `container`. */
  private placeholder: Comment | null = null;
  /** Attributes set on the moved menu to keep its inherited direction and theme, with their old values. */
  private movedAttributes: [name: string, value: string | null][] = [];

  /** Where the current press started, to tell a drag out of the menu from a click. */
  private pressTarget: EventTarget | null = null;
  private readonly onDocumentPointerdown = (event: PointerEvent) => {
    this.pressTarget = event.target;
  };

  private readonly onDocumentClick = (event: MouseEvent) => {
    const pressTarget = this.pressTarget;
    this.pressTarget = null;
    const path = event.composedPath();
    // A press that starts inside the menu (or a popup opened from it) and ends outside it,
    // such as selecting text in a field of the menu, fires its click on an element around both. It is not a click
    // outside the menu.
    if (
      pressTarget instanceof Node &&
      containsFloating(this.element, pressTarget) &&
      !path.includes(this.element)
    ) {
      return;
    }
    if (this.toggleElement && path.includes(this.toggleElement)) {
      return;
    }
    const inside = path.includes(this.element);
    // A popup opened from inside the menu, such as a popover or a typeahead's suggestions,
    // sits at the end of the page. Clicks in it belong to that popup, not to the menu.
    if (!inside && containsFloating(this.element, event.target as Node | null)) {
      return;
    }
    const autoClose = this.autoClose();
    if (
      autoClose === false ||
      (autoClose === 'inside' && !inside) ||
      (autoClose === 'outside' && inside)
    ) {
      return;
    }
    // Clicks on form controls and submenu triggers inside the menu keep it open.
    const target = event.target as HTMLElement;
    if (inside && target.closest('form, input, select, textarea, label, .submenu > .menu-item')) {
      return;
    }
    // An item chosen from the menu would take focus with it as the menu hides.
    const focusInside = inside && this.element.contains(this.document.activeElement);
    this.hide();
    if (focusInside) {
      this.toggleElement?.focus();
    }
  };

  private readonly onDocumentFocusin = (event: FocusEvent) => {
    const target = event.target as Node;
    const autoClose = this.autoClose();
    if (
      (autoClose === true || autoClose === 'outside') &&
      !containsFloating(this.element, target) &&
      !this.toggleElement?.contains(target)
    ) {
      this.hide();
    }
  };

  constructor() {
    let rendered = false;
    afterRenderEffect(() => {
      const open = this.isOpen();
      if (open === rendered) {
        return;
      }
      rendered = open;
      if (open) {
        this.moveToContainer();
        this.startPositioning();
        this.document.addEventListener('pointerdown', this.onDocumentPointerdown, true);
        this.document.addEventListener('click', this.onDocumentClick);
        this.document.addEventListener('focusin', this.onDocumentFocusin);
        if (this.pendingFocus) {
          this.focusItem(this.pendingFocus);
          this.pendingFocus = null;
        }
      } else {
        this.removeDocumentListeners();
      }
      void waitForTransition(this.element).then(() => {
        if (this.isOpen() !== open) {
          return;
        }
        if (open) {
          this.shown.emit();
        } else {
          this.stopPositioning?.();
          this.stopPositioning = undefined;
          this.restoreFromContainer();
          this.hidden.emit();
        }
      });
    });
  }

  /** Opens the menu. Pass `'first'` or `'last'` to move focus to that item. */
  show(focus?: FocusTarget): void {
    if (focus) {
      if (this.isOpen()) {
        this.focusItem(focus);
      } else {
        this.pendingFocus = focus;
      }
    }
    this.setOpen(true);
  }

  hide(): void {
    this.setOpen(false);
  }

  toggle(): void {
    this.setOpen(!this.isOpen());
  }

  /** Positions the menu again, for example after its content or `reference` changed. */
  update(): Promise<void> {
    if (this.stopPositioning) {
      // Start over, as the element or point to follow is fixed for as long as it runs.
      this.stopPositioning();
      this.stopPositioning = undefined;
      this.startPositioning();
    }
    return updatePosition(this.element);
  }

  /** @internal Called by `bsMenuToggle`. */
  registerToggle(element: HTMLElement | null): void {
    this.toggleElement = element;
  }

  ngOnDestroy(): void {
    this.removeDocumentListeners();
    this.stopPositioning?.();
    if (this.placeholder) {
      // Angular removed the menu's view, which no longer holds the moved menu.
      this.placeholder.remove();
      this.placeholder = null;
      this.element.remove();
    }
  }

  /**
   * @internal Called by `bsMenuToggle` on Tab. A menu moved to its `container` sits
   * elsewhere in the page, so Tab from the toggle moves into it, as if it followed the
   * toggle. Returns whether it took focus.
   */
  focusFromToggle(): boolean {
    if (!this.placeholder || !this.isOpen()) {
      return false;
    }
    const first = tabbables(this.element)[0];
    first?.focus();
    return !!first;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hide();
      this.toggleElement?.focus();
      return;
    }
    if (event.key === 'Tab') {
      this.onTab(event);
      return;
    }
    // Leave arrow keys to text fields inside the menu.
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) {
      return;
    }
    const items = this.items();
    if (!items.length) {
      return;
    }
    const current = items.indexOf(target);
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = current === -1 ? 0 : (current + 1) % items.length;
        break;
      case 'ArrowUp':
        next = current === -1 ? items.length - 1 : (current - 1 + items.length) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    items[next]?.focus();
  }

  private items(): HTMLElement[] {
    return menuItems(this.element);
  }

  private focusItem(which: FocusTarget): void {
    const items = this.items();
    (which === 'first' ? items[0] : items.at(-1))?.focus();
  }

  /** Tab and Shift+Tab at the edges of a moved menu continue from its toggle. */
  private onTab(event: KeyboardEvent): void {
    const toggle = this.toggleElement;
    if (!this.placeholder || !toggle) {
      return;
    }
    const items = tabbables(this.element);
    let next: HTMLElement | null = null;
    if (event.shiftKey && event.target === items.at(0)) {
      next = toggle;
    } else if (!event.shiftKey && event.target === items.at(-1)) {
      next = adjacentTabbable(toggle, false, [this.element]);
    }
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  private startPositioning(): void {
    const toggle = this.toggleElement;
    if (!toggle || this.stopPositioning || this.display() === 'static') {
      return;
    }
    const reference = this.reference();
    const target =
      reference === 'toggle'
        ? toggle
        : reference === 'parent'
          ? (toggle.parentElement ?? toggle)
          : reference;
    const stop = autoPosition(target, this.element, () => ({
      opener: toggle,
      placement: this.placement(),
      offset: this.offset(),
      boundary: this.boundary(),
      strategy: this.strategy(),
      // A scrolling menu would clip its submenus, so menus with submenus keep their height.
      fitHeight: !this.element.querySelector('.submenu'),
      matchWidth: this.matchWidth,
      // A moved menu would stay on screen when its toggle is hidden.
      onReferenceHidden: () => {
        if (this.placeholder) {
          this.hide();
        }
      },
    }));
    const stopWatching = target === toggle ? undefined : this.hideWith(toggle);
    this.stopPositioning = () => {
      stop();
      stopWatching?.();
    };
  }

  /** Closes a moved menu when its toggle is hidden while the element it is next to is not. */
  private hideWith(toggle: HTMLElement): () => void {
    let visible = false;
    const observer = new ResizeObserver(() => {
      if (toggle.getClientRects().length > 0) {
        visible = true;
      } else if (visible && this.placeholder) {
        this.hide();
      }
    });
    observer.observe(toggle);
    return () => {
      observer.disconnect();
    };
  }

  private containerElement(): HTMLElement | null {
    return resolveContainer(this.container(), this.document);
  }

  private moveToContainer(): void {
    const container = this.containerElement();
    if (!container || this.element.parentElement === container) {
      return;
    }
    const direction = getComputedStyle(this.element).direction;
    const theme = this.element.closest('[data-bs-theme]')?.getAttribute('data-bs-theme') ?? null;
    if (!this.placeholder) {
      this.placeholder = this.document.createComment('bsMenu');
      this.element.before(this.placeholder);
    }
    container.append(this.element);
    // Keep the text direction and color theme the menu had in its place.
    if (getComputedStyle(this.element).direction !== direction) {
      this.setMovedAttribute('dir', direction);
    }
    const movedTheme = this.element.closest('[data-bs-theme]')?.getAttribute('data-bs-theme');
    if (movedTheme !== theme) {
      // With no theme around it, the menu was light, Bootstrap's default.
      this.setMovedAttribute('data-bs-theme', theme ?? 'light');
    }
  }

  private setMovedAttribute(name: string, value: string): void {
    this.movedAttributes.push([name, this.element.getAttribute(name)]);
    this.element.setAttribute(name, value);
  }

  private restoreFromContainer(): void {
    if (this.placeholder) {
      this.placeholder.replaceWith(this.element);
      this.placeholder = null;
    }
    for (const [name, value] of this.movedAttributes) {
      if (value === null) {
        this.element.removeAttribute(name);
      } else {
        this.element.setAttribute(name, value);
      }
    }
    this.movedAttributes = [];
  }

  private removeDocumentListeners(): void {
    this.document.removeEventListener('pointerdown', this.onDocumentPointerdown, true);
    this.document.removeEventListener('click', this.onDocumentClick);
    this.pressTarget = null;
    this.document.removeEventListener('focusin', this.onDocumentFocusin);
  }

  private setOpen(open: boolean): void {
    if (this.openState() !== open) {
      this.openState.set(open);
      this.openChange.emit(open);
    }
  }
}

/**
 * Makes an element open and close a `bsMenu`, and keeps `aria-expanded` and
 * `aria-controls` in sync. ArrowDown and ArrowUp open the menu and focus its first or
 * last item.
 */
@Directive({
  selector: '[bsMenuToggle]',
  host: {
    '[class.show]': 'menu().isOpen()',
    '[attr.aria-expanded]': 'menu().isOpen()',
    '[attr.aria-controls]': 'menu().id()',
    '[attr.role]': 'isButton ? null : "button"',
    '(click)': 'onClick($event)',
    '(keydown.space)': 'onSpace($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class BsMenuToggle {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isButton = this.element.tagName === 'BUTTON';

  /** The menu to toggle. */
  readonly menu = input.required<BsMenu>({ alias: 'bsMenuToggle' });

  constructor() {
    effect((onCleanup) => {
      const menu = this.menu();
      menu.registerToggle(this.element);
      onCleanup(() => menu.registerToggle(null));
    });
  }

  protected onClick(event: MouseEvent): void {
    if (!this.isButton) {
      event.preventDefault();
    }
    this.menu().toggle();
  }

  /** Links don't activate on Space, but `role="button"` promises they do. */
  protected onSpace(event: Event): void {
    if (!this.isButton) {
      event.preventDefault();
      // Holding Space repeats keydown, but a button activates only once.
      if (!(event instanceof KeyboardEvent && event.repeat)) {
        this.menu().toggle();
      }
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.menu().show('first');
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.menu().show('last');
        break;
      case 'Escape':
        if (this.menu().isOpen()) {
          event.preventDefault();
          this.menu().hide();
        }
        break;
      case 'Tab':
        if (!event.shiftKey && this.menu().focusFromToggle()) {
          event.preventDefault();
        }
        break;
    }
  }
}

const TOP_LEVEL = {};
/** Top-level submenus of each menu, so opening one closes the others. */
const topLevelSubmenus = new WeakMap<object, Set<BsSubmenu>>();

/**
 * Nested menu inside a `bsMenu`. Put it on a wrapper holding a `.menu-item` trigger
 * followed by a `.menu` of items. The submenu opens on hover and on click (set the menu's
 * `submenuTrigger` to choose), and with the arrow key that points into it, and can be
 * nested again.
 *
 * ```html
 * <div bsSubmenu>
 *   <button class="menu-item" type="button">Share</button>
 *   <div class="menu">
 *     <button class="menu-item" type="button">Email</button>
 *   </div>
 * </div>
 * ```
 */
@Directive({
  selector: '[bsSubmenu]',
  exportAs: 'bsSubmenu',
  host: {
    class: 'submenu',
    '[class.show]': 'isOpen()',
    '(click)': 'onClick($event)',
    '(mouseover)': 'onMouseover($event)',
    '(mouseleave)': 'scheduleClose()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class BsSubmenu implements OnDestroy {
  private readonly config = inject(BS_MENU_CONFIG);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly rootMenu = inject(BsMenu, { optional: true });
  private readonly parentSubmenu = inject(BsSubmenu, { optional: true, skipSelf: true });
  private readonly openState = signal(false);
  /** Whether the submenu is open. */
  readonly isOpen = this.openState.asReadonly();
  /**
   * `false` opens this submenu only on click and keyboard, whatever the menu's
   * `submenuTrigger`.
   */
  readonly hover = input(this.config.hover ?? true, { transform: booleanAttribute });

  private readonly children = new Set<BsSubmenu>();
  private stopPositioning: (() => void) | undefined;
  private closeTimer: ReturnType<typeof setTimeout> | undefined;
  /** Opened by hovering the trigger, so the click that usually follows keeps it open. */
  private openedByHover = false;

  constructor() {
    this.group().add(this);
    // Close with the menu or submenu this one sits in.
    effect(() => {
      if (this.rootMenu?.isOpen() === false || this.parentSubmenu?.isOpen() === false) {
        untracked(() => this.close());
      }
    });
    afterRenderEffect(() => {
      const trigger = this.trigger();
      if (trigger) {
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-expanded', String(this.isOpen()));
      }
    });
  }

  /** Opens the submenu. Pass `'first'` to also focus its first item. */
  open(focus?: 'first'): void {
    clearTimeout(this.closeTimer);
    const menu = this.menu();
    if (!menu) {
      return;
    }
    for (const sibling of this.siblings()) {
      sibling.close();
    }
    if (!this.openState()) {
      this.openState.set(true);
      menu.classList.add('show');
      // Stay transparent until Floating UI has placed the submenu.
      menu.style.opacity = '0';
      this.stopPositioning = autoPosition(this.element, menu, () => ({
        placement: 'end-start',
        offset: 0,
        boundary: this.rootMenu?.boundary() ?? 'clippingParents',
        fallbackPlacements: ['start-start', 'end-end', 'start-end'],
        // On a narrow screen with no room on either side, overlap the parent menu
        // rather than run off the screen.
        crossAxisShift: true,
      }));
      requestAnimationFrame(() => (menu.style.opacity = ''));
    }
    if (focus) {
      menuItems(menu)[0]?.focus();
    }
  }

  /** Closes the submenu and any submenus inside it. */
  close(): void {
    clearTimeout(this.closeTimer);
    if (!this.openState()) {
      return;
    }
    for (const child of this.children) {
      child.close();
    }
    this.openedByHover = false;
    this.openState.set(false);
    this.menu()?.classList.remove('show');
    this.stopPositioning?.();
    this.stopPositioning = undefined;
  }

  ngOnDestroy(): void {
    this.close();
    this.group().delete(this);
  }

  protected onClick(event: MouseEvent): void {
    if (this.isTriggerEvent(event)) {
      if (this.openMode() === 'hover') {
        return;
      }
      if (this.openedByHover) {
        // A tap sends mouseover right before click, and a mouse click follows a hover.
        this.openedByHover = false;
      } else if (this.openState()) {
        this.close();
      } else {
        this.open();
      }
    }
  }

  protected onMouseover(event: MouseEvent): void {
    if (this.openMode() === 'click') {
      return;
    }
    clearTimeout(this.closeTimer);
    if (this.isTriggerEvent(event) && !this.openState()) {
      this.open();
      this.openedByHover = true;
    }
  }

  protected scheduleClose(): void {
    if (this.openMode() === 'click') {
      return;
    }
    clearTimeout(this.closeTimer);
    const delay = this.rootMenu?.submenuDelay() ?? this.config.submenuDelay ?? 100;
    this.closeTimer = setTimeout(() => this.close(), delay);
  }

  /** What opens this submenu, from the menu's `submenuTrigger` and this `hover` input. */
  private openMode(): BsSubmenuTrigger {
    if (!this.hover()) {
      return 'click';
    }
    return this.rootMenu?.submenuTrigger() ?? this.config.submenuTrigger ?? 'both';
  }

  protected onKeydown(event: KeyboardEvent): void {
    const rtl = getComputedStyle(this.element).direction === 'rtl';
    const into = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    const trigger = this.trigger();
    const menu = this.menu();
    if (!trigger || !menu || isShortcut(event)) {
      return;
    }
    if (event.target === trigger) {
      if (event.key === into || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        this.open('first');
      }
      return;
    }
    const item = event.target as HTMLElement;
    if (item.closest('.menu') !== menu) {
      // The event comes from a nested submenu, which handles it.
      return;
    }
    const items = menuItems(menu);
    const current = items.indexOf(item);
    let next: number;
    switch (event.key) {
      case back:
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.close();
        trigger.focus();
        return;
      case 'ArrowDown':
        next = (current + 1) % items.length;
        break;
      case 'ArrowUp':
        next = (current - 1 + items.length) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    items[next]?.focus();
  }

  private trigger(): HTMLElement | null {
    return this.element.querySelector<HTMLElement>(':scope > .menu-item');
  }

  private menu(): HTMLElement | null {
    return this.element.querySelector<HTMLElement>(':scope > .menu');
  }

  private isTriggerEvent(event: Event): boolean {
    const trigger = this.trigger();
    return !!trigger && trigger.contains(event.target as Node);
  }

  private siblings(): BsSubmenu[] {
    return [...this.group()].filter((submenu) => submenu !== this);
  }

  /** The submenus next to this one: children of the same submenu or top-level menu. */
  private group(): Set<BsSubmenu> {
    if (this.parentSubmenu) {
      return this.parentSubmenu.children;
    }
    const key = this.rootMenu ?? TOP_LEVEL;
    let group = topLevelSubmenus.get(key);
    if (!group) {
      group = new Set();
      topLevelSubmenus.set(key, group);
    }
    return group;
  }
}

/** The menu directives, to add to `imports` together. */
export const BS_MENU = [BsMenu, BsMenuToggle, BsSubmenu] as const;

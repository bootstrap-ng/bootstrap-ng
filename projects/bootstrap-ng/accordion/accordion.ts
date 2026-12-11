import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  Provider,
} from '@angular/core';
import { BsTheme, configToken, provideConfig, themeClass, uniqueId } from 'bootstrap-ng/util';

/** Defaults for the inputs of accordions. Inputs set on a component win over them. */
export interface BsAccordionConfig {
  /** Accordion size. */
  size: 'sm' | 'md';
  /** Removes the outer borders and rounded corners. */
  flush: boolean;
  /** Allows only one item to be open at a time. */
  exclusive: boolean;
}

/** The defaults set with `provideBsAccordionConfig()`. */
export const BS_ACCORDION_CONFIG = configToken<BsAccordionConfig>('BS_ACCORDION_CONFIG');

/**
 * Sets defaults for the inputs of accordions, for the whole app in `bootstrapApplication()`,
 * or for part of it in a component's `providers`.
 *
 * ```ts
 * providers: [provideBsAccordionConfig({ exclusive: false })]
 * ```
 */
export function provideBsAccordionConfig(config: Partial<BsAccordionConfig>): Provider {
  return provideConfig(BS_ACCORDION_CONFIG, config);
}

/**
 * Accordion built on native `<details>` and `<summary>` elements. The browser handles
 * opening and closing, so no JavaScript runs for the core behavior.
 *
 * ```html
 * <div bsAccordion>
 *   <details bsAccordionItem open>
 *     <summary bsAccordionHeader>Item #1</summary>
 *     <div bsAccordionBody>Content</div>
 *   </details>
 * </div>
 * ```
 */
@Directive({
  selector: '[bsAccordion]',
  exportAs: 'bsAccordion',
  host: {
    class: 'accordion',
    '[class]': 'classes()',
  },
})
export class BsAccordion {
  private readonly config = inject(BS_ACCORDION_CONFIG);
  /** Theme color of open items. */
  readonly theme = input<BsTheme | null>(null);
  /** Accordion size. */
  readonly size = input<'sm' | 'md'>(this.config.size ?? 'md');
  /** Removes the outer borders and rounded corners. */
  readonly flush = input(this.config.flush ?? false, { transform: booleanAttribute });
  /** Allows only one item to be open at a time. */
  readonly exclusive = input(this.config.exclusive ?? true, { transform: booleanAttribute });
  /** Group name shared by the `<details>` elements. Generated when not set. */
  readonly name = input(uniqueId('bs-accordion'));

  protected readonly classes = computed(() =>
    [
      themeClass(this.theme()),
      this.size() === 'sm' ? 'accordion-sm' : '',
      this.flush() ? 'accordion-flush' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}

/** One collapsible item of a `bsAccordion`. Apply it to a `<details>` element. */
@Directive({
  selector: 'details[bsAccordionItem]',
  exportAs: 'bsAccordionItem',
  host: {
    class: 'accordion-item',
    '[attr.name]': 'groupName()',
    '[open]': 'isOpen()',
    '(toggle)': 'onToggle()',
  },
})
export class BsAccordionItem {
  private readonly element = inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;
  private readonly accordion = inject(BsAccordion, { optional: true });
  private animation: Animation | null = null;
  /** Set once the item has painted, so the toggle event of an item that starts open is not animated. */
  private painted = false;

  /** Whether the item is open. Supports two-way binding with `[(open)]`. */
  // eslint-disable-next-line @angular-eslint/no-input-rename -- `open` state pattern, see AGENTS.md
  readonly openInput = input(false, { alias: 'open', transform: booleanAttribute });
  /** Emits the new open state when it changes from inside the item. */
  readonly openChange = output<boolean>();
  private readonly openState = linkedSignal(() => this.openInput());
  /** Current open state. */
  readonly isOpen = this.openState.asReadonly();

  protected readonly groupName = computed(() =>
    this.accordion?.exclusive() ? this.accordion.name() : null,
  );

  constructor() {
    afterNextRender(() => {
      setTimeout(() => (this.painted = true));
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

  private setOpen(open: boolean): void {
    if (this.openState() !== open) {
      this.openState.set(open);
      this.openChange.emit(open);
    }
  }

  protected onToggle(): void {
    // Sync with the browser, which also closes other items in an exclusive group.
    this.setOpen(this.element.open);
    this.animatePanel();
  }

  /**
   * Bootstrap animates the panel's `block-size` between `0` and `auto`, which needs
   * `interpolate-size`. Where the browser lacks it, such as Safari and Firefox, the
   * transition holds the old size and then jumps. There, this shows the panel at full
   * size without its transition and animates the item's own height instead, since
   * Safari cannot animate `::details-content` with the Web Animations API. It uses
   * Bootstrap's duration and easing, so reduced motion, which has no transition, stays
   * still.
   */
  private animatePanel(): void {
    if (!panelNeedsFallback()) {
      return;
    }
    const element = this.element;
    const panel = () => getComputedStyle(element, '::details-content');
    // While an animation runs, the frozen class hides Bootstrap's transition, so reuse its timing.
    const timing = this.animation
      ? (this.animation.effect?.getTiming() as KeyframeAnimationOptions)
      : transitionTiming(panel(), 'block-size');
    if (!timing || !this.painted) {
      return;
    }

    const current = this.animation ? element.getBoundingClientRect().height : null;
    this.animation?.cancel();
    addFallbackStyles(element);
    element.classList.add(FROZEN_CLASS, SHOWN_CLASS);
    const openHeight = element.getBoundingClientRect().height;
    const closedHeight = this.closedHeight();
    const [from, to] = element.open ? [closedHeight, openHeight] : [openHeight, closedHeight];

    element.style.overflow = 'clip';
    const animation = element.animate({ blockSize: [`${current ?? from}px`, `${to}px`] }, timing);
    this.animation = animation;
    const done = () => {
      if (this.animation !== animation) {
        return;
      }
      this.animation = null;
      element.style.removeProperty('overflow');
      // Drop the full size first and apply it while transitions are still off, so
      // Bootstrap's transition does not replay.
      element.classList.remove(SHOWN_CLASS);
      panel().getPropertyValue('block-size');
      element.classList.remove(FROZEN_CLASS);
    };
    animation.onfinish = done;
    animation.oncancel = done;
  }

  /** Height of the item with its panel shut: down to the bottom of the `<summary>`. */
  private closedHeight(): number {
    const element = this.element;
    const summary = element.querySelector(':scope > summary');
    const box = element.getBoundingClientRect();
    if (!summary) {
      return 0;
    }
    const style = getComputedStyle(element);
    return (
      summary.getBoundingClientRect().bottom -
      box.top +
      (Number.parseFloat(style.paddingBlockEnd) || 0) +
      (Number.parseFloat(style.borderBlockEndWidth) || 0)
    );
  }
}

const FROZEN_CLASS = 'bs-accordion-frozen';
const SHOWN_CLASS = 'bs-accordion-shown';
const styledRoots = new WeakSet<Document | ShadowRoot>();

/** Adds the rules that turn off the panel's transition and show it while the item animates. */
function addFallbackStyles(element: Element): void {
  const root = element.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot) || styledRoots.has(root)) {
    return;
  }
  styledRoots.add(root);
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(
    `.${FROZEN_CLASS}::details-content{transition:none!important}` +
      `.${SHOWN_CLASS}::details-content{block-size:auto!important;content-visibility:visible!important}`,
  );
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
}

/** Duration and easing of the transition of `property`, or `null` when it has none. */
function transitionTiming(
  style: CSSStyleDeclaration,
  property: string,
): { duration: number; easing: string; delay: number } | null {
  const list = (value: string) => value.split(/,(?![^(]*\))/).map((item) => item.trim());
  const properties = list(style.transitionProperty);
  const index = properties.findIndex((name) => name === property || name === 'all');
  if (index < 0) {
    return null;
  }
  const pick = (values: string[]) => values[index % values.length] ?? '';
  const milliseconds = (value: string) =>
    Number.parseFloat(value) * (value.endsWith('ms') ? 1 : 1000) || 0;
  const duration = milliseconds(pick(list(style.transitionDuration)));
  if (duration <= 0) {
    return null;
  }
  return {
    duration,
    easing: pick(list(style.transitionTimingFunction)) || 'ease',
    delay: milliseconds(pick(list(style.transitionDelay))),
  };
}

/** Whether the browser styles `::details-content` but cannot animate it to `auto`. */
function panelNeedsFallback(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    CSS.supports('selector(::details-content)') &&
    !CSS.supports('interpolate-size', 'allow-keywords')
  );
}

/** Header of an accordion item. Apply it to the `<summary>` element. */
@Component({
  selector: 'summary[bsAccordionHeader]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content />
    <svg
      class="accordion-icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true">
      <path d="m2 5 6 6 6-6" />
    </svg>
  `,
  host: { class: 'accordion-header' },
})
export class BsAccordionHeader {}

/** Body of an accordion item. */
@Directive({
  selector: '[bsAccordionBody]',
  host: { class: 'accordion-body' },
})
export class BsAccordionBody {}

/** The accordion directives, to add to `imports` together. */
export const BS_ACCORDION = [
  BsAccordion,
  BsAccordionItem,
  BsAccordionHeader,
  BsAccordionBody,
] as const;

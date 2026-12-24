import {
  arrow,
  autoUpdate,
  computePosition,
  flip,
  offset,
  type Placement,
  shift,
  size,
} from '@floating-ui/dom';
import type { BsBreakpoint } from './theme';

type BsSide = 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';

/**
 * Where a floating element (tooltip, popover, menu) sits next to its trigger.
 * `start` and `end` follow the text direction, like Bootstrap's logical placements.
 */
export type BsPlacement = BsSide | `${BsSide}-start` | `${BsSide}-end`;

/**
 * A placement that can change at Bootstrap's breakpoints: space-separated placements,
 * each with an optional breakpoint prefix that applies it from that width up. For
 * example, `'top md:end'` is on top on narrow screens and at the end from `md` up.
 */
export type BsResponsivePlacement =
  BsPlacement | `${BsPlacement} ${BsBreakpoint}:${string}` | `${BsBreakpoint}:${string}`;

/** Bootstrap's breakpoints from narrow to wide, for pages without its `--bs-breakpoint-*` variables. */
const BREAKPOINTS: readonly (readonly [name: BsBreakpoint, minWidth: string])[] = [
  ['sm', '576px'],
  ['md', '768px'],
  ['lg', '1024px'],
  ['xl', '1280px'],
  ['2xl', '1536px'],
];

/**
 * The placement that applies at the current viewport width: the one of the widest
 * matching breakpoint, or else the one without a prefix, or else `fallback`.
 */
function activePlacement(
  placement: BsResponsivePlacement,
  fallback: BsPlacement = 'bottom-start',
): BsPlacement {
  if (!placement.includes(':')) {
    return placement as BsPlacement;
  }
  const placements = new Map<string, BsPlacement>();
  for (const part of placement.split(/\s+/).filter(Boolean)) {
    const [value = '', breakpoint = ''] = part.split(':').reverse();
    placements.set(breakpoint, value as BsPlacement);
  }
  const styles = getComputedStyle(document.documentElement);
  let active = placements.get('') ?? fallback;
  for (const [name, defaultWidth] of BREAKPOINTS) {
    const value = placements.get(name);
    if (value) {
      const minWidth = styles.getPropertyValue(`--bs-breakpoint-${name}`).trim() || defaultWidth;
      if (matchMedia(`(min-width: ${minWidth})`).matches) {
        active = value;
      }
    }
  }
  return active;
}

/** Resolves `start` / `end` sides to `left` / `right` for the element's text direction. */
export function resolvePlacement(placement: BsPlacement, element: Element): Placement {
  const rtl = getComputedStyle(element).direction === 'rtl';
  return placement
    .replace(/^start(?=-|$)/, rtl ? 'right' : 'left')
    .replace(/^end(?=-|$)/, rtl ? 'left' : 'right') as Placement;
}

export interface FloatingOptions {
  /** Read again on every update, so a responsive placement follows the window's width. */
  placement: BsResponsivePlacement;
  /** Used where a responsive placement sets none for the width. Defaults to `'bottom-start'`. */
  defaultPlacement?: BsPlacement;
  /**
   * Distance from the trigger, in pixels, or `mainAxis` (distance) and `crossAxis`
   * (shift along the trigger).
   */
  offset: number | { mainAxis?: number; crossAxis?: number };
  fallbackPlacements?: BsPlacement[];
  /** Arrow element, positioned along the edge the floating element faces. */
  arrow?: HTMLElement | null;
  /** CSS position. `'fixed'` escapes ancestors with `overflow: hidden`. Defaults to `'absolute'`. */
  strategy?: BsPositionStrategy;
  /**
   * Also moves it away from the side it was placed on to keep it in view, over the
   * reference if there is no room next to it.
   */
  crossAxisShift?: boolean;
  /**
   * Limits its height to the space left in the viewport and scrolls the rest, when it
   * is taller than that space.
   */
  fitHeight?: boolean;
  /** Makes it at least as wide as the reference, also when the reference resizes. */
  matchWidth?: boolean;
  /**
   * Called instead of positioning when the reference is no longer rendered, such as
   * when an ancestor is hidden with `display: none` or it left the page. Without it,
   * Floating UI would place the floating element at the top left corner of the page.
   */
  onReferenceHidden?: () => void;
}

/** CSS position of a floating element. */
export type BsPositionStrategy = 'absolute' | 'fixed';

/** The reference of each positioned floating element, to find what opened it. */
const references = new WeakMap<Element, Element>();

/**
 * Whether `node` is inside `container`, or inside a floating element (tooltip, popover,
 * menu, suggestion list or date picker) opened from inside it, at any depth. Such
 * elements are appended to the end of the page, outside the element that opened them.
 */
export function containsFloating(container: Node, node: Node | null): boolean {
  const seen = new Set<Node>();
  let current = node;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (container.contains(current)) {
      return true;
    }
    let reference: Element | undefined;
    for (
      let element = current instanceof Element ? current : current.parentElement;
      element && !reference;
      element = element.parentElement
    ) {
      reference = references.get(element);
    }
    current = reference ?? null;
  }
  return false;
}

/**
 * Keeps `floating` positioned next to `reference` with Floating UI while either moves.
 * Sets `data-bs-placement` to the final placement, which Bootstrap's CSS reads for
 * the arrow and transform origin. Returns a function that stops the updates.
 */
export function autoPosition(
  reference: HTMLElement,
  floating: HTMLElement,
  options: () => FloatingOptions,
): () => void {
  const update = async () => {
    const {
      placement,
      defaultPlacement,
      fallbackPlacements,
      arrow: arrowElement,
      strategy = 'absolute',
      crossAxisShift = false,
      fitHeight = false,
      matchWidth = false,
      onReferenceHidden,
      ...rest
    } = options();
    if (!reference.isConnected || reference.getClientRects().length === 0) {
      onReferenceHidden?.();
      return;
    }
    const middleware = [
      offset(rest.offset),
      flip({
        fallbackPlacements: fallbackPlacements?.map((p) => resolvePlacement(p, reference)),
      }),
      shift({ padding: 4, crossAxis: crossAxisShift }),
    ];
    if (fitHeight || matchWidth) {
      middleware.push(
        size({
          padding: 4,
          apply: (state) => {
            if (matchWidth) {
              state.elements.floating.style.minWidth = `${state.rects.reference.width}px`;
            }
            if (fitHeight) {
              fitAvailableHeight(state);
            }
          },
        }),
      );
    }
    if (arrowElement) {
      middleware.push(arrow({ element: arrowElement }));
    }

    const result = await computePosition(reference, floating, {
      placement: resolvePlacement(activePlacement(placement, defaultPlacement), reference),
      middleware,
      strategy,
    });

    if (!floating.isConnected) {
      return;
    }

    Object.assign(floating.style, {
      position: strategy,
      left: `${result.x}px`,
      top: `${result.y}px`,
      margin: '0',
    });
    floating.setAttribute('data-bs-placement', result.placement);

    if (arrowElement && result.middlewareData.arrow) {
      const { x, y } = result.middlewareData.arrow;
      const vertical = result.placement.startsWith('top') || result.placement.startsWith('bottom');
      Object.assign(arrowElement.style, {
        position: 'absolute',
        left: vertical && x !== undefined ? `${x}px` : '',
        top: !vertical && y !== undefined ? `${y}px` : '',
      });
    }
  };

  references.set(floating, reference);
  const stop = autoUpdate(reference, floating, () => {
    void update();
  });
  return () => {
    stop();
    if (references.get(floating) === reference) {
      references.delete(floating);
    }
  };
}

/** Caps the floating element at the available height, but only when it needs it. */
function fitAvailableHeight({
  availableHeight,
  elements,
}: {
  availableHeight: number;
  elements: { floating: HTMLElement };
}): void {
  const { style } = elements.floating;
  // Measure the height that the element's own CSS gives it.
  style.maxHeight = '';
  style.overflowY = '';
  if (elements.floating.offsetHeight > availableHeight) {
    style.maxHeight = `${Math.max(0, Math.floor(availableHeight))}px`;
    style.overflowY = 'auto';
  }
}

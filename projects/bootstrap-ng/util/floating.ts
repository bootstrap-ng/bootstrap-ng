import {
  type Boundary,
  arrow,
  autoUpdate,
  computePosition,
  type ComputePositionReturn,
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

/** Position and size of an element in the viewport, in pixels. */
export interface BsRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A distance in pixels, or `[skidding, distance]`, where skidding moves it along the reference. */
export type BsOffsetValue = number | readonly [skidding: number, distance: number];

/** Computes an offset from the placement and the rectangles of both elements, on every update. */
export type BsOffsetFunction = (state: {
  /** Where it is about to be placed, such as `bottom-start`, with `left` and `right` for the sides. */
  placement: string;
  /** Rectangle of the element it is placed next to. */
  reference: BsRect;
  /** Rectangle of the floating element. */
  floating: BsRect;
}) => BsOffsetValue;

/** How far a floating element sits from the element it is placed next to. */
export type BsOffset = BsOffsetValue | BsOffsetFunction;

/**
 * What a floating element has to stay inside of: `'clippingParents'` for every ancestor
 * that clips it and the viewport, or an element for that element and the viewport.
 */
export type BsBoundary = 'clippingParents' | HTMLElement;

/** Something to place a floating element next to that isn't an element, such as the pointer. */
export interface BsVirtualElement {
  getBoundingClientRect(): DOMRect;
}

/** Parses `offset="0,8"` and `offset="8"` attributes into an offset. */
export function parseOffset(value: BsOffset | string): BsOffset {
  if (typeof value !== 'string') {
    return value;
  }
  const [first = 0, second] = value.split(',').map((part) => Number.parseFloat(part) || 0);
  return second === undefined ? first : [first, second];
}

/**
 * The element that a `container` input names, or `null` for `false`. Static attributes
 * arrive as strings: `container`, `container="true"`, `container="false"`.
 */
export function resolveContainer(
  container: boolean | string | HTMLElement,
  document: Document,
): HTMLElement | null {
  if (container === false || container === 'false') {
    return null;
  }
  if (container === true || container === '' || container === 'true' || container === 'body') {
    return document.body;
  }
  return typeof container === 'string' ? document.querySelector<HTMLElement>(container) : container;
}

export interface FloatingOptions {
  /**
   * The element that opened it, when that isn't the reference. Its text direction applies.
   * Read once.
   */
  opener?: HTMLElement;
  /** Read again on every update, so a responsive placement follows the window's width. */
  placement: BsResponsivePlacement;
  /** Used where a responsive placement sets none for the width. Defaults to `'bottom-start'`. */
  defaultPlacement?: BsPlacement;
  /** Distance from the reference. */
  offset: BsOffset;
  /** What it flips and shifts to stay inside of. Defaults to `'clippingParents'`. */
  boundary?: BsBoundary;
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

/** What opened each positioned floating element. */
const openers = new WeakMap<Element, Element>();

/** Positions each positioned floating element again. */
const updates = new WeakMap<Element, () => Promise<void>>();

/** Positions a floating element again, if `autoPosition()` positions it now. */
export function updatePosition(floating: Element): Promise<void> {
  return updates.get(floating)?.() ?? Promise.resolve();
}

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
    let opener: Element | undefined;
    for (
      let element = current instanceof Element ? current : current.parentElement;
      element && !opener;
      element = element.parentElement
    ) {
      opener = openers.get(element);
    }
    current = opener ?? null;
  }
  return false;
}

/**
 * Keeps `floating` positioned next to `reference` with Floating UI while either moves.
 * Sets `data-bs-placement` to the final placement, which Bootstrap's CSS reads for
 * the arrow and transform origin. Returns a function that stops the updates.
 */
export function autoPosition(
  reference: HTMLElement | BsVirtualElement,
  floating: HTMLElement,
  options: () => FloatingOptions,
): () => void {
  const opener = options().opener ?? (reference instanceof HTMLElement ? reference : floating);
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
      offset: offsetOption,
      boundary: boundaryOption = 'clippingParents',
    } = options();
    if (isHidden(reference)) {
      onReferenceHidden?.();
      return;
    }
    const boundary = boundaryOption === 'clippingParents' ? 'clippingAncestors' : boundaryOption;
    const middleware = [
      offsetBy(offsetOption),
      flip({
        boundary,
        fallbackPlacements: fallbackPlacements?.map((p) => resolvePlacement(p, opener)),
      }),
      shift({ boundary, padding: 4, crossAxis: crossAxisShift }),
    ];
    if (fitHeight || matchWidth) {
      middleware.push(sizeTo(boundary, matchWidth, fitHeight));
    }
    if (arrowElement) {
      middleware.push(arrow({ element: arrowElement }));
    }

    const result = await computePosition(reference, floating, {
      placement: resolvePlacement(activePlacement(placement, defaultPlacement), opener),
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

    if (arrowElement) {
      placeArrow(arrowElement, result);
    }
  };

  openers.set(floating, opener);
  updates.set(floating, update);
  const stop = autoUpdate(reference, floating, () => {
    void update();
  });
  return () => {
    stop();
    if (updates.get(floating) === update) {
      openers.delete(floating);
      updates.delete(floating);
    }
  };
}

/** Moves the arrow along its side of the tip to point at the reference. */
function placeArrow(element: HTMLElement, { middlewareData, placement }: ComputePositionReturn) {
  if (!middlewareData.arrow) {
    return;
  }
  const { x, y } = middlewareData.arrow;
  const vertical = placement.startsWith('top') || placement.startsWith('bottom');
  Object.assign(element.style, {
    position: 'absolute',
    left: vertical && x !== undefined ? `${x}px` : '',
    top: !vertical && y !== undefined ? `${y}px` : '',
  });
}

/** Whether an element isn't rendered. Virtual elements always count as rendered. */
function isHidden(reference: HTMLElement | BsVirtualElement): boolean {
  return (
    reference instanceof Element &&
    (!reference.isConnected || reference.getClientRects().length === 0)
  );
}

/** Floating UI's `size` middleware to match the reference's width and fit the height left. */
function sizeTo(boundary: Boundary, matchWidth: boolean, fitHeight: boolean) {
  return size({
    boundary,
    padding: 4,
    apply: (state) => {
      if (matchWidth) {
        state.elements.floating.style.minWidth = `${state.rects.reference.width}px`;
      }
      if (fitHeight) {
        fitAvailableHeight(state);
      }
    },
  });
}

/** Floating UI's `offset` middleware for an offset in Bootstrap's order of the axes. */
function offsetBy(value: BsOffset) {
  return offset(({ placement, rects }) => {
    const result =
      typeof value === 'function'
        ? value({ placement, reference: rects.reference, floating: rects.floating })
        : value;
    return typeof result === 'number' ? result : { crossAxis: result[0], mainAxis: result[1] };
  });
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

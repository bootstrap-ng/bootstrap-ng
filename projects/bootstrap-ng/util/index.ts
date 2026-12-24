export * from './theme';
export { getTransitionDuration, waitForTransition } from './transition';
export { uniqueId } from './id';
export type {
  BsBoundary,
  BsOffset,
  BsOffsetFunction,
  BsOffsetValue,
  BsPlacement,
  BsPositionStrategy,
  BsRect,
  BsResponsivePlacement,
  BsVirtualElement,
} from './floating';
export { BsLiveAnnouncer } from './announcer';

// Shared by the other entry points. Not re-exported from `bootstrap-ng` and not part of the public API.
export { configToken, provideConfig } from './config';
export {
  autoPosition,
  containsFloating,
  parseOffset,
  resolveContainer,
  updatePosition,
} from './floating';
export { adjacentTabbable, tabbables } from './focus';
export { openFromHash } from './hash-target';
export { replaceDescribedBy } from './id';
export { isImeKey } from './ime';
export { MODAL_GUEST_ATTRIBUTE, modalHost, releaseModalGuests } from './modal';

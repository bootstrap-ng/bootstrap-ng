export * from './theme';
export { getTransitionDuration, waitForTransition } from './transition';
export { uniqueId } from './id';
export type { BsPlacement, BsPositionStrategy, BsResponsivePlacement } from './floating';
export { BsLiveAnnouncer } from './announcer';

// Shared by the other entry points. Not re-exported from `bootstrap-ng` and not part of the public API.
export { configToken, provideConfig } from './config';
export { autoPosition, containsFloating } from './floating';
export { adjacentTabbable, tabbables } from './focus';
export { replaceDescribedBy } from './id';
export { MODAL_GUEST_ATTRIBUTE, modalHost, releaseModalGuests } from './modal';

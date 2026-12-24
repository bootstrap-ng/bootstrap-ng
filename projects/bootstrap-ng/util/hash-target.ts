import { Location } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ElementRef,
  inject,
  Injector,
  untracked,
} from '@angular/core';
import { waitForTransition } from './transition';

export interface HashTargetOptions {
  /** Whether the element opens from the URL. */
  enabled: () => boolean;
  /** Id that the URL fragment has to match. */
  id: () => string;
  /** Opens the element. Returns `false` when it can't open now. */
  open: () => boolean;
}

/**
 * Opens the element of the current directive, then scrolls to it, when the URL's
 * fragment (`#id`) is its id: on load, and when the URL changes through a link, the
 * browser's history or the Angular router. Call it in an injection context.
 */
export function openFromHash({ enabled, id, open }: HashTargetOptions): void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);

  // Runs in the browser only.
  afterRenderEffect((onCleanup) => {
    if (!enabled()) {
      return;
    }
    const target = id();
    // `Location` also reports the router's `pushState` navigations, which fire no `hashchange`.
    const location = injector.get(Location);
    let last: string | null = null;
    const check = () => {
      const current = fragment(location.path(true));
      // A link to a fragment reports `popstate` and `hashchange`.
      if (current === last) {
        return;
      }
      last = current;
      if (!isFragmentOf(current, target) || !open()) {
        return;
      }
      const scroll = async () => {
        await waitForTransition(element);
        if (element.isConnected && isFragmentOf(fragment(location.path(true)), target)) {
          element.scrollIntoView();
        }
      };
      // A closed element has no box to scroll to until the open state is rendered.
      afterNextRender(() => void scroll(), { injector });
    };
    onCleanup(location.onUrlChange(check));
    untracked(check);
  });
}

function fragment(url: string): string | null {
  const index = url.indexOf('#');
  return index === -1 ? null : url.slice(index + 1);
}

/** Whether the fragment names the id, as it is or decoded, like browsers match them. */
function isFragmentOf(value: string | null, id: string): boolean {
  if (value === null || value === id) {
    return value === id;
  }
  try {
    return decodeURIComponent(value) === id;
  } catch {
    return false;
  }
}

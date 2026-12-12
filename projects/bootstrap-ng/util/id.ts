let nextId = 0;

/** Returns an id that is unique for this page, such as `bs-collapse-3`. */
export function uniqueId(prefix: string): string {
  return `${prefix}-${nextId++}`;
}

/**
 * Swaps the ids one directive put in an element's `aria-describedby` for new ones, and
 * keeps the ids that the template or other directives put there, so several directives
 * on one element, such as a form control and a tooltip, can share the attribute.
 */
export function replaceDescribedBy(
  element: Element,
  previous: readonly string[],
  next: readonly string[],
): void {
  const ids = (element.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((id) => id && !previous.includes(id));
  for (const id of next) {
    if (id && !ids.includes(id)) {
      ids.push(id);
    }
  }
  if (ids.length) {
    element.setAttribute('aria-describedby', ids.join(' '));
  } else {
    element.removeAttribute('aria-describedby');
  }
}

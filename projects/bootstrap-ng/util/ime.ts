/**
 * Whether a keydown belongs to an input method, such as the Enter that accepts a Japanese
 * conversion or the Escape that cancels it, and not to the text field. Such an Escape is
 * also kept from closing the menu or dialog around the field.
 */
export function isImeKey(event: KeyboardEvent): boolean {
  // Safari ends the composition before the keydown that finishes it, and marks that key with 229.
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- nothing else tells it apart.
  if (!event.isComposing && event.keyCode !== 229) {
    return false;
  }
  if (event.key === 'Escape') {
    event.stopPropagation();
    if (!event.isComposing) {
      // Keep Safari from clearing a search field itself.
      event.preventDefault();
    }
  }
  return true;
}

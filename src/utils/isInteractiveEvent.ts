const INTERACTIVE_SELECTOR = [
  'a[href]',
  'area[href]',
  'audio[controls]',
  'button',
  'embed',
  'iframe',
  'input',
  'label',
  'object',
  'option',
  'select',
  'summary',
  'textarea',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="checkbox"]',
  '[role="combobox"]',
  '[role="gridcell"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="radio"]',
  '[role="searchbox"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="textbox"]',
  '[role="treeitem"]',
].join(',')

/**
 * Checks if an event originated on or inside an interactive element, e.g. a
 * link, button, form control or an element with an interactive ARIA role. Must
 * be called while the event is being dispatched.
 *
 * @param event The event to check.
 *
 * @returns `true` if the event originated on or inside an interactive element,
 *          `false` otherwise.
 */
export function isInteractiveEvent(event: Event): boolean {
  return event.composedPath()
    .some(node => node instanceof Element && node.matches(INTERACTIVE_SELECTOR))
}

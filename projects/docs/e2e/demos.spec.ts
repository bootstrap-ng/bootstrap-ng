import { expect, type Page, test } from './fixtures';

/** The live preview of the example under the section heading with this id. */
function example(page: Page, section: string) {
  return page.locator(`h2#${section} ~ docs-example`).first().locator('.docs-example-preview');
}

test('accordion items close each other', async ({ page }) => {
  await page.goto('components/accordion/');
  const demo = example(page, 'basic');
  const items = demo.locator('details');
  await expect(items.nth(0)).toHaveAttribute('open', '');
  await demo.getByText('Accordion item #2').click();
  await expect(items.nth(1)).toHaveAttribute('open', '');
  await expect(items.nth(0)).not.toHaveAttribute('open', '');
});

test('a dismissible alert closes and can be shown again', async ({ page }) => {
  await page.goto('components/alert/');
  const demo = example(page, 'dismissible');
  await demo.getByRole('button', { name: 'Close' }).click();
  await expect(demo.getByRole('alert')).toHaveCount(0);
  // Focus moves on from the close button instead of dropping to the page.
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BUTTON');
  await demo.getByRole('button', { name: 'Show the alert again' }).click();
  await expect(demo.getByRole('alert')).toBeVisible();
});

test('alerts show labelled icons centered on their first line', async ({ page }) => {
  await page.goto('components/alert/');
  const demo = example(page, 'icons');
  await expect(demo.locator('bs-icon svg')).toHaveCount(4);
  await expect(demo.getByRole('img', { name: 'Warning:' })).toBeVisible();
  const wrapper = demo.locator('.alert-icon').last();
  const lineHeight = await demo
    .locator('[bsAlert] p')
    .last()
    .evaluate((p) => parseFloat(getComputedStyle(p).lineHeight));
  expect((await wrapper.boundingBox())!.height).toBeCloseTo(lineHeight, 0);
});

test('a collapse toggles its content', async ({ page }) => {
  await page.goto('components/collapse/');
  const demo = example(page, 'basic');
  const toggle = demo.getByRole('button', { name: 'Toggle details' });
  const content = demo.locator('.collapse');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(content).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(content).toBeVisible();
});

test('collapses with the same parent close each other', async ({ page }) => {
  await page.goto('components/collapse/');
  const demo = example(page, 'parent');
  await demo.getByRole('button', { name: 'Shipping' }).click();
  await expect(demo.getByText('Orders ship')).toBeVisible();
  await demo.getByRole('button', { name: 'Returns' }).click();
  await expect(demo.getByText('Send items back')).toBeVisible();
  await expect(demo.getByText('Orders ship')).toBeHidden();
});

test('a collapse and a tab open from the URL and from links to them', async ({ page }) => {
  await page.goto('components/collapse/#release-notes');
  const notes = page.locator('#release-notes');
  await expect(notes).toBeInViewport();

  await page.goto('components/collapse/');
  await expect(notes).toBeHidden();
  await page.getByRole('link', { name: 'Link to the release notes' }).click();
  await expect(notes).toBeInViewport();

  await page.goto('components/tab/#settings-pane-billing');
  await expect(page.locator('#settings-pane-billing')).toBeInViewport();
  await expect(page.locator('#settings-tab-billing')).toHaveAttribute('aria-selected', 'true');
});

test('a checkbox opens a collapse through two-way binding', async ({ page }) => {
  await page.goto('components/collapse/');
  const demo = example(page, 'model');
  const checkbox = demo.getByRole('checkbox', { name: 'Show advanced options' });
  const content = demo.locator('.collapse');
  await expect(content).toBeHidden();
  await checkbox.check();
  await expect(content).toBeVisible();
  await expect(demo).toContainText('Events: shown');
  await checkbox.uncheck();
  await expect(content).toBeHidden();
});

test('a dialog traps focus, closes on Escape and restores focus', async ({ page }) => {
  await page.goto('components/dialog/');
  const demo = example(page, 'basic');
  const opener = demo.getByRole('button', { name: 'Open dialog' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Dialog title' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('native dialog element');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test('dialog size examples open at their widths', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('components/dialog/');
  const sizes = example(page, 'sizes');
  await sizes.getByRole('button', { name: 'Open .dialog-lg' }).click();
  const large = page.getByRole('dialog', { name: '.dialog-lg' });
  await expect(large).toBeVisible();
  expect((await large.boundingBox())?.width).toBe(800);
  await page.keyboard.press('Escape');
  await expect(large).toBeHidden();
  const fullscreen = example(page, 'fullscreen');
  await fullscreen.getByRole('button', { name: 'Open .dialog-fullscreen' }).click();
  const dialog = page.getByRole('dialog', { name: '.dialog-fullscreen' });
  await expect(dialog).toBeVisible();
  expect((await dialog.boundingBox())?.width).toBe(1600);
});

test('a drawer opens from its toggle and closes from its close button', async ({ page }) => {
  await page.goto('components/drawer/');
  const demo = example(page, 'basic');
  await demo.getByRole('button', { name: 'Open drawer' }).click();
  const drawer = demo.getByRole('dialog', { name: 'Drawer' });
  await expect(drawer).toBeVisible();
  await drawer.getByRole('button', { name: 'Close' }).click();
  await expect(drawer).toBeHidden();
});

test('a dialog opened from code returns its result', async ({ page }) => {
  await page.goto('components/dialog/');
  const demo = example(page, 'service');
  const opener = demo.getByRole('button', { name: 'Delete report.pdf' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Delete report.pdf?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(demo).toContainText('Result: deleted');
  await expect(opener).toBeFocused();
  await opener.click();
  // Escape only closes the dialog once it is open.
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(demo).toContainText('Result: kept');
});

test('a drawer opened from code returns the picked option', async ({ page }) => {
  await page.goto('components/drawer/');
  const demo = example(page, 'service');
  await demo.getByRole('button', { name: 'Choose a size' }).click();
  const drawer = page.getByRole('dialog', { name: 'Size' });
  await expect(drawer).toBeVisible();
  await drawer.getByRole('button', { name: 'Large' }).click();
  await expect(drawer).toHaveCount(0);
  await expect(demo).toContainText('Size: Large');
});

test('a typeahead suggests values and picks one with the keyboard', async ({ page }) => {
  await page.goto('forms/typeahead/');
  const demo = example(page, 'example');
  const input = demo.getByRole('combobox', { name: 'Country' });
  await input.fill('land');
  const listbox = page.getByRole('listbox');
  await expect(listbox.getByRole('option')).toHaveText([
    'Finland',
    'Iceland',
    'Ireland',
    'Netherlands',
    'New Zealand',
    'Switzerland',
  ]);
  await expect(page.locator('body > [aria-live="polite"]')).toHaveText('6 suggestions available');
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
  await input.press('Enter');
  await expect(input).toHaveValue('Iceland');
  await expect(listbox).toHaveCount(0);
  await expect(demo).toContainText('Value: Iceland');
});

test('a typeahead waits for its minimum length', async ({ page }) => {
  await page.goto('forms/typeahead/');
  const demo = example(page, 'min-length');
  const input = demo.getByRole('combobox', { name: 'Airport' });
  await input.fill('a');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await input.fill('an');
  const listbox = page.getByRole('listbox');
  await expect(listbox.getByRole('option')).toHaveText([
    'FRA Frankfurt',
    'LAX Los Angeles',
    'SFO San Francisco',
  ]);
  await listbox.getByRole('option', { name: 'SFO San Francisco' }).click();
  await expect(demo).toContainText('Value: SFO San Francisco');
});

test('a typeahead adds each pick to a list and clears the input', async ({ page }) => {
  await page.goto('forms/typeahead/');
  const demo = example(page, 'select');
  const input = demo.getByRole('combobox', { name: 'Add a team member' });
  const team = demo.getByRole('list', { name: 'Team' });
  await expect(team).toContainText('No one yet.');
  await input.fill('grace');
  await page.getByRole('listbox').getByRole('option', { name: 'Grace Hopper' }).click();
  await expect(input).toHaveValue('');
  await expect(team.getByRole('listitem')).toHaveText(['Grace Hopper']);
  await input.fill('grace');
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test('Escape clears the search in a combobox menu, then closes it', async ({ page }) => {
  await page.goto('forms/combobox/');
  const demo = example(page, 'search-menu-items');
  const toggle = demo.getByRole('combobox', { name: 'Country' });
  await toggle.click();
  const search = demo.getByRole('searchbox', { name: 'Search countries' });
  await search.fill('jap');
  const options = demo.getByRole('listbox').getByRole('option');
  await expect(options).toHaveText(['Japan']);
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(options).toHaveCount(10);
  await search.press('Escape');
  await expect(search).toBeHidden();
  await expect(toggle).toBeFocused();
});

test('an editable combobox filters as you type and selects with Enter', async ({ page }) => {
  await page.goto('forms/combobox/');
  const demo = example(page, 'editable');
  const input = demo.getByRole('combobox', { name: 'Language' });
  await input.fill('jap');
  const listbox = demo.getByRole('listbox', { name: 'Language' });
  await expect(listbox.getByRole('option')).toHaveText(['Japanese']);
  await expect(demo).toContainText('Value: none');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('Japanese');
  await expect(input).toBeFocused();
  await expect(demo).toContainText('Value: ja');
});

test('an editable combobox adds and removes chips', async ({ page }) => {
  await page.goto('forms/combobox/');
  const demo = example(page, 'free-entry-values');
  const input = demo.getByRole('combobox', { name: 'Tags' });
  await input.fill('css, boot');
  await demo.getByRole('option', { name: 'Bootstrap' }).click();
  await expect(demo.locator('.chip')).toHaveText(['Angular', 'css', 'Bootstrap']);
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await demo.getByRole('button', { name: 'Remove Angular' }).click();
  await expect(demo.locator('.chip')).toHaveText(['css', 'Bootstrap']);
  // Backspace in the empty field selects the last chip, and again removes it.
  await input.focus();
  await page.keyboard.press('Backspace');
  await expect(demo.locator('.chip').last()).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(demo).toContainText('Value: css');
  await expect(input).toBeFocused();
});

test('a clearable input clears its value and keeps focus', async ({ page }) => {
  await page.goto('forms/form-control/');
  const demo = example(page, 'clearable');
  const input = demo.getByRole('searchbox', { name: 'Search' });
  await expect(input).toHaveValue('Bootstrap');
  await demo.getByRole('button', { name: 'Clear' }).click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await expect(demo.getByRole('button', { name: 'Clear' })).toBeHidden();
  await expect(demo).toContainText('Value:');
  await input.fill('Angular');
  await expect(demo.getByRole('button', { name: 'Clear' })).toBeVisible();
  await expect(demo).toContainText('Value: Angular');
});

test('an async typeahead renders custom items and binds the picked object', async ({ page }) => {
  await page.goto('forms/typeahead/');
  const demo = example(page, 'async');
  const input = demo.getByRole('combobox', { name: 'Framework' });
  await input.fill('Kiwi');
  await input.blur();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(demo).toContainText('Pick a framework from the list.');
  await input.fill('an');
  const listbox = page.getByRole('listbox');
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await listbox.getByRole('option', { name: /Django/ }).click();
  await expect(demo).toContainText('Picked: Django');
  await expect(input).not.toHaveAttribute('aria-invalid');
});

test('a calendar counts the nights of a range and toggles multiple dates', async ({ page }) => {
  // The calendars open on the current month.
  await page.clock.setFixedTime(new Date(2026, 10, 15));
  await page.goto('forms/calendar/');
  const range = example(page, 'range');
  await range.getByRole('gridcell', { name: /December 7, 2026/ }).click();
  await range.getByRole('gridcell', { name: /December 10, 2026/ }).click();
  await expect(range).toContainText('3 nights');
  const multiple = example(page, 'multiple');
  const day = multiple.getByRole('gridcell', { name: /November 30, 2026/ });
  await day.click();
  await multiple
    .getByRole('gridcell', { name: /November 27, 2026/ })
    .first()
    .click();
  await expect(multiple).toContainText('2 dates picked');
  await day.click();
  await expect(multiple).toContainText('1 date picked');
});

test('a datepicker follows the page color mode, not the system one', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    localStorage.setItem('docs-color-mode', 'light');
  });
  await page.goto('forms/datepicker/');
  await example(page, 'overview').getByRole('combobox').click();
  const calendar = page.getByRole('dialog', { name: 'Choose date' });
  await expect(calendar).toHaveCSS('color-scheme', 'light');
  await expect(calendar).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('a datepicker shows week numbers', async ({ page }) => {
  await page.goto('forms/datepicker/');
  await example(page, 'week-numbers').getByRole('combobox', { name: 'ISO week numbers' }).click();
  const calendar = page.getByRole('dialog', { name: 'Choose date' });
  await expect(calendar.getByRole('columnheader', { name: 'Week' })).toBeVisible();
  await expect(calendar.getByRole('rowheader').first()).toHaveText(/^\s*\d+\s*$/);
});

test('a datepicker reads typed dates and keeps text it rejects', async ({ page }) => {
  await page.goto('forms/datepicker/');
  const demo = example(page, 'typed-dates');
  const input = demo.getByRole('combobox', { name: 'Delivery date' });
  await input.fill('31/02/2026');
  // Tab moves focus into the calendar, and Escape closes it, marking the input touched.
  await input.press('Tab');
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('31/02/2026');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(demo.getByText('Enter the date as DD/MM/YYYY.')).toBeVisible();
  await input.fill('27/11/2026');
  await input.press('Tab');
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('27/11/2026');
  await expect(input).not.toHaveAttribute('aria-invalid');
});

test('a datepicker opens from its calendar button, not on focus', async ({ page }) => {
  await page.goto('forms/datepicker/');
  const demo = example(page, 'calendar-button');
  const input = demo.getByRole('combobox', { name: 'Departure date' });
  const toggle = demo.getByRole('button', { name: 'Choose departure date' });
  const calendar = page.getByRole('dialog', { name: 'Choose date' });
  await input.click();
  await expect(calendar).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(calendar.locator('[data-vc-date-btn]:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(toggle).toBeFocused();
});

test('a datepicker selects today with its Today button', async ({ page }) => {
  await page.goto('forms/datepicker/');
  const input = example(page, 'today-and-clear').getByRole('combobox', {
    name: 'Appointment date',
  });
  await input.click();
  const calendar = page.getByRole('dialog', { name: 'Choose date' });
  await calendar.getByRole('button', { name: 'Today' }).click();
  await expect(calendar).toHaveCount(0);
  await expect(input).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  await expect(input).toBeFocused();
  await input.click();
  await calendar.getByRole('button', { name: 'Clear' }).click();
  await expect(input).toHaveValue('');
});

test('a range datepicker shows presets and an end date hint', async ({ page }) => {
  await page.goto('forms/datepicker/');
  const demo = example(page, 'date-presets');
  const trigger = demo.getByRole('button', { name: /Report dates/ });
  await demo.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(trigger).toHaveText(/^\s*(\d{2}\/\d{2}\/\d{4}) – \1\s*$/);
  const today = (await trigger.textContent())?.trim().split(' – ')[0] ?? '';
  await trigger.click();
  const calendar = page.getByRole('dialog', { name: 'Choose date' });
  await expect(calendar.locator('[data-vc-date-btn]:focus')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(trigger).toContainText(`${today} – MM/DD/YYYY`);
  await expect(calendar.getByRole('status')).toHaveText('Choose an end date.');
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveText(`${today} – ${today}`);
});

test('a datepicker footer selects dates and closes', async ({ page }) => {
  await page.goto('forms/datepicker/');
  const input = example(page, 'custom-footer').getByRole('combobox', { name: 'Stay' });
  await input.click();
  await page
    .getByRole('dialog', { name: 'Choose date' })
    .getByRole('button', { name: '3 nights' })
    .click();
  await expect(input).toHaveValue(/^\d{4}-\d{2}-\d{2} – \d{4}-\d{2}-\d{2}$/);
});

test('a datepicker marks holidays', async ({ page }) => {
  await page.goto('forms/datepicker/');
  await example(page, 'holidays').getByRole('combobox', { name: 'Delivery date' }).click();
  const christmas = page
    .getByRole('dialog', { name: 'Choose date' })
    .getByRole('button', { name: 'Friday, December 25, 2026, Christmas Day' });
  await expect(christmas).toHaveClass(/fg-danger/);
  await expect(christmas).toHaveAttribute('title', 'Christmas Day');
});

test('a menu opens with the keyboard and moves focus between items', async ({ page }) => {
  await page.goto('components/menu/');
  const demo = example(page, 'basic');
  const toggle = demo.getByRole('button', { name: 'Toggle menu' });
  await toggle.focus();
  await page.keyboard.press('ArrowDown');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(demo.getByRole('button', { name: 'Menu item 1' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(demo.getByRole('button', { name: 'Menu item 2' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('a menu with container="body" escapes overflow: hidden and comes back', async ({ page }) => {
  await page.goto('components/menu/');
  const demo = example(page, 'offset-and-container');
  const menu = page.locator('body > .menu.show');
  await demo.getByRole('button', { name: 'Rendered in body' }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Action', exact: true }).click();
  await expect(menu).toHaveCount(0);
  await expect(demo.locator('.menu')).toHaveCount(3);
});

test('submenus open only on click with submenuTrigger click', async ({ page }) => {
  await page.goto('components/menu/');
  const demo = example(page, 'submenu-trigger');
  await demo.getByRole('button', { name: 'Opens on click' }).click();
  const trigger = demo.getByRole('button', { name: 'Export as' }).first();
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
});

test('a rating changes by click and arrow keys', async ({ page }) => {
  await page.goto('forms/rating/');
  const demo = example(page, 'how-it-works');
  const rating = demo.getByRole('slider', { name: 'Rating' });
  await expect(rating).toHaveAttribute('aria-valuenow', '3');
  await rating.locator('> span').nth(4).click();
  await expect(rating).toHaveAttribute('aria-valuenow', '5');
  await expect(demo.getByText('Value: 5')).toBeVisible();
  await rating.press('ArrowLeft');
  await rating.press('ArrowLeft');
  await expect(rating).toHaveAttribute('aria-valuetext', '3 out of 5');
});

test('right-to-left tabs and ratings follow the reading direction', async ({ page }) => {
  await page.goto('getting-started/internationalization/');
  const demo = example(page, 'rtl');
  const home = demo.getByRole('tab', { name: 'الرئيسية' });
  await home.click();
  await home.press('ArrowLeft');
  await expect(demo.getByRole('tab', { name: 'الملف الشخصي' })).toBeFocused();
  const rating = demo.getByRole('slider', { name: 'التقييم' });
  await expect(rating).toHaveAttribute('aria-valuenow', '3');
  await rating.press('ArrowLeft');
  await expect(rating).toHaveAttribute('aria-valuenow', '4');
  await expect(rating).toHaveAttribute('aria-valuetext', '٤ من ٥');
});

test('filled rating stars line up with the empty ones', async ({ page }) => {
  await page.goto('forms/rating/');
  const star = example(page, 'how-it-works').getByRole('slider').locator('> span').first();
  const empty = await star.locator('> svg').boundingBox();
  const filled = await star.locator('> span > svg').boundingBox();
  expect(filled?.y).toBeCloseTo(empty?.y ?? Number.NaN, 1);
});

test('a half rating star shows half of a full-size star', async ({ page }) => {
  await page.goto('forms/rating/');
  const star = example(page, 'half-stars').getByRole('slider').locator('> span').nth(2);
  const empty = await star.locator('> svg').boundingBox();
  const clip = await star.locator('> span').boundingBox();
  const filled = await star.locator('> span > svg').boundingBox();
  expect(filled?.width).toBeCloseTo(empty?.width ?? Number.NaN, 1);
  expect(filled?.height).toBeCloseTo(empty?.height ?? Number.NaN, 1);
  expect(clip?.width).toBeCloseTo((empty?.width ?? Number.NaN) / 2, 1);
});

test('a file dropzone lists picked files and rejects ones over its limits', async ({ page }) => {
  await page.goto('forms/file-dropzone/');
  const basic = example(page, 'how-it-works');
  await basic.getByLabel('Files').setInputFiles([
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
    { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from('png') },
  ]);
  const list = basic.getByRole('list', { name: 'Selected files' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(basic.getByText('Selected: 2')).toBeVisible();
  await list.getByRole('button', { name: 'Remove notes.txt' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);

  const limits = example(page, 'limits');
  await limits
    .getByLabel('Photos')
    .setInputFiles([
      { name: 'report.pdf', mimeType: 'application/pdf', buffer: Buffer.from('pdf') },
    ]);
  await expect(limits.getByText('report.pdf isn’t an accepted file type.')).toBeVisible();
  await expect(limits.getByText('Last rejected: 1')).toBeVisible();
});

test('placeholder links in examples stay on the page', async ({ page }) => {
  await page.goto('components/nav-overflow/');
  const url = page.url();
  const demo = example(page, 'keep');
  await demo.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(url);
  await demo.getByRole('button', { name: 'More' }).click();
  await demo.getByRole('link', { name: 'Help' }).click();
  await expect(page).toHaveURL(url);
});

test('tabs switch panes by click and arrow keys', async ({ page }) => {
  await page.goto('components/tab/');
  const demo = example(page, 'basic');
  await demo.getByRole('tab', { name: 'Profile' }).click();
  await expect(demo.getByRole('tabpanel')).toContainText('Profile tab’s content');
  await page.keyboard.press('ArrowRight');
  await expect(demo.getByRole('tab', { name: 'Contact' })).toBeFocused();
  await expect(demo.getByRole('tab', { name: 'Contact' })).toHaveAttribute('aria-selected', 'true');
  await expect(demo.getByRole('tabpanel')).toContainText('Contact tab’s content');
});

test('arrow keys move focus between toolbar buttons', async ({ page }) => {
  await page.goto('components/button-group/');
  const toolbar = example(page, 'toolbar').getByRole('toolbar');
  await toolbar.getByRole('button', { name: '3' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(toolbar.getByRole('button', { name: '4' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(toolbar.getByRole('button', { name: '5' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(toolbar.getByRole('button', { name: '1' })).toBeFocused();
});

test('radio toggle buttons select one option at a time', async ({ page }) => {
  await page.goto('components/button-group/');
  const group = example(page, 'radio-toggles').getByRole('group', {
    name: 'Basic radio toggle button group',
  });
  await group.getByText('Radio 2').click();
  await expect(group.getByRole('radio', { name: 'Radio 2' })).toBeChecked();
  await expect(group.getByRole('radio', { name: 'Radio 1' })).not.toBeChecked();
});

test('a tooltip shows on hover and on focus', async ({ page }) => {
  await page.goto('components/tooltip/');
  const demo = example(page, 'basic');
  const button = demo.getByRole('button', { name: 'Top' });
  await button.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Tooltip on top');
  await expect(button).toHaveAccessibleDescription('Tooltip on top');
  await page.mouse.move(0, 0);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await button.focus();
  await expect(page.getByRole('tooltip')).toHaveText('Tooltip on top');
});

test('a tooltip changes its placement at breakpoints', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 800 });
  await page.goto('components/tooltip/');
  await example(page, 'responsive-placement').getByRole('button', { name: 'Top, end' }).focus();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveAttribute('data-bs-placement', 'top');
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(tooltip).toHaveAttribute('data-bs-placement', 'bottom');
});

test('a tooltip with an HTML template keeps the spaces between tags', async ({ page }) => {
  await page.goto('components/tooltip/');
  await example(page, 'template').getByRole('button', { name: 'Tooltip with HTML' }).hover();
  await expect(page.getByRole('tooltip')).toHaveText('Tooltip with HTML');
});

test('a toast shows and closes', async ({ page }) => {
  await page.goto('components/toasts/');
  const demo = example(page, 'basic');
  await demo.getByRole('button', { name: 'Show toast' }).click();
  const toast = demo.locator('.toast');
  await expect(toast).toBeVisible();
  await expect(toast).toContainText('Hello, world!');
  // Screen readers hear it through the persistent live region.
  await expect(page.locator('body > [aria-live="polite"]')).toContainText('Hello, world!');
  await toast.getByRole('button', { name: 'Close' }).click();
  await expect(toast).toBeHidden();
});

test('a carousel moves to the next slide', async ({ page }) => {
  await page.goto('components/carousel/');
  const demo = example(page, 'basic');
  const slides = demo.locator('.carousel-item');
  await expect(slides.nth(0)).toHaveClass(/active/);
  await demo.locator('[bsCarouselNext], .btn-icon').last().click();
  await expect(slides.nth(1)).toHaveClass(/active/);
  await expect(slides.nth(1)).toBeInViewport();
  await expect(page.locator('body > [aria-live="polite"]')).toHaveText(/^Slide 2 of \d+$/);
});

test('examples show their source and copy it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('components/alert/');
  const block = page.locator('h2#dismissible ~ docs-example').first();
  await expect(block.getByRole('tab', { name: 'HTML' })).toHaveAttribute('aria-selected', 'true');
  await expect(block.locator('docs-code')).toContainText('bsAlert');
  await block.getByRole('tab', { name: 'TypeScript' }).click();
  await expect(block.locator('docs-code')).toContainText('@Component');

  const copy = block.getByRole('button', { name: 'Copy' });
  await copy.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Copy');
  await copy.click();
  await expect(block.getByRole('button', { name: 'Copied' })).toBeVisible();
  await expect(page.getByRole('tooltip')).toHaveText('Copied!');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('@Component');
});

/** Clicks an example's StackBlitz button and returns the form fields it posts to StackBlitz. */
async function openInStackBlitz(page: Page, section: string): Promise<URLSearchParams> {
  const context = page.context();
  await context.route('https://stackblitz.com/**', (route) =>
    route.fulfill({ body: 'StackBlitz', contentType: 'text/plain' }),
  );
  const submitted = context.waitForEvent('request', (request) =>
    request.url().startsWith('https://stackblitz.com/run?'),
  );
  await page
    .locator(`h2#${section} ~ docs-example`)
    .first()
    .getByRole('button', { name: 'Open in StackBlitz' })
    .click();
  const request = await submitted;
  expect(request.method()).toBe('POST');
  return new URLSearchParams(request.postData() ?? '');
}

test('examples open in StackBlitz', async ({ page }) => {
  await page.goto('components/alert/');
  const fields = await openInStackBlitz(page, 'dismissible');
  expect(fields.get('project[template]')).toBe('node');
  expect(fields.get('project[files][src/app/dismissible.ts]')).toContain('AlertDismissibleExample');
  expect(fields.get('project[files][src/app/dismissible.html]')).toContain('bsAlert');
  const packageJson = fields.get('project[files][package.json]');
  expect(packageJson).toContain('"bootstrap-ng": "next"');
  expect(packageJson).not.toContain('"bootstrap":');
  expect(packageJson).not.toContain('@angular/router');
  expect(fields.get('project[files][src/index.html]')).toContain(
    'https://cdn.jsdelivr.net/npm/bootstrap@',
  );
  expect(fields.get('project[files][src/main.ts]')).not.toContain('provideRouter');
});

test('examples that use the router install it in StackBlitz', async ({ page }) => {
  await page.goto('components/breadcrumb/');
  const fields = await openInStackBlitz(page, 'router');
  expect(fields.get('project[files][package.json]')).toContain('@angular/router');
  expect(fields.get('project[files][src/main.ts]')).toContain('provideRouter([])');
});

test('examples with helper components open the example in StackBlitz', async ({ page }) => {
  await page.goto('components/dialog/');
  const fields = await openInStackBlitz(page, 'service');
  expect(fields.get('project[files][src/main.ts]')).toContain(
    'bootstrapApplication(DialogServiceExample',
  );
  expect(fields.get('project[files][src/app/service.ts]')).toContain('class ConfirmDelete');
});

test('home page copies the install command', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('');
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'npm i bootstrap-ng bootstrap@next @floating-ui/dom',
  );
});

test('icons load from their libraries and labelled icons are images', async ({ page }) => {
  await page.goto('components/icon/');
  const demo = example(page, 'libraries');
  await expect(demo.locator('bs-icon > svg')).toHaveCount(20);
  const basic = example(page, 'basic');
  await expect(basic.getByRole('img', { name: 'Notifications' }).locator('svg')).toHaveCount(1);
  await expect(basic.locator('bs-icon[aria-hidden="true"]')).toHaveCount(3);
});

test('a table sorts, searches and pages', async ({ page }) => {
  await page.goto('components/table/');
  const sorting = example(page, 'sorting');
  const name = sorting.getByRole('columnheader', { name: 'Name' });
  await expect(name).toHaveAttribute('aria-sort', 'ascending');
  await name.getByRole('button').click();
  await expect(name).toHaveAttribute('aria-sort', 'descending');
  await expect(page.locator('body > [aria-live="polite"]')).toHaveText(
    'Sorted by Name, descending',
  );

  const paging = example(page, 'search-and-pagination');
  await expect(paging.locator('tbody tr')).toHaveCount(8);
  await paging.getByRole('button', { name: '6' }).click();
  await expect(paging.locator('[aria-current="page"]')).toHaveText('6');
  await paging.getByLabel('Search employees').fill('ava');
  await expect(paging.locator('tbody tr')).toHaveCount(5);
  await expect(paging.locator('[aria-current="page"]')).toHaveText('1');
  await expect(paging).toContainText('5 of 48 employees');
});

test('table rows can be selected and expanded', async ({ page }) => {
  await page.goto('components/table/');
  const selection = example(page, 'selection');
  await selection.getByRole('checkbox', { name: 'Select all rows' }).check();
  await expect(selection.locator('tbody tr.table-active')).toHaveCount(5);
  await selection.getByRole('checkbox', { name: 'Select all rows' }).uncheck();
  await expect(selection).toContainText('Selected: nobody');

  const detail = example(page, 'expandable-rows');
  const toggle = detail.getByRole('button', { name: 'Show details' }).first();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(detail.locator('dl')).toBeVisible();
});

test('toggle buttons stay pressed', async ({ page }) => {
  await page.goto('components/button/');
  const italic = example(page, 'toggle').getByRole('button', { name: 'Italic' });
  await expect(italic).toHaveAttribute('aria-pressed', 'false');
  await italic.click();
  await expect(italic).toHaveAttribute('aria-pressed', 'true');
  await expect(italic).toHaveClass(/\bactive\b/);
});

test('table columns resize with the keyboard and move with buttons', async ({ page }) => {
  await page.goto('components/table/');
  const demo = example(page, 'columns');
  const handle = demo.getByRole('separator', { name: 'Resize Name' });
  await expect(handle).toHaveAttribute('aria-valuenow', '180');
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '190');
  await demo.getByRole('button', { name: 'Move Name right' }).click();
  await expect(demo.locator('thead th').nth(1)).toContainText('Name');
  await demo.getByRole('checkbox', { name: 'Show Department' }).check();
  await expect(demo.getByRole('columnheader', { name: 'Department' })).toBeVisible();
});

test('a menu lines up with the parent of its toggle', async ({ page }) => {
  await page.goto('components/menu/');
  const demo = example(page, 'reference');
  await demo.getByRole('button', { name: 'More' }).click();
  const menu = demo.locator('.menu');
  await expect(menu).toBeVisible();
  const group = await demo.getByRole('group', { name: 'Save' }).boundingBox();
  await expect.poll(async () => (await menu.boundingBox())?.x).toBeCloseTo(group!.x, 0);
});

test('a dialog asks before closing with unsaved changes', async ({ page }) => {
  await page.goto('components/dialog/');
  await example(page, 'before-close').getByRole('button', { name: 'Edit name' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit name' });
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Grace');
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('alert')).toContainText('unsaved changes');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

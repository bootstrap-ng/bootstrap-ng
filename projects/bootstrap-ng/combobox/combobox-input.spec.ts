import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsFormField, BsFormLabel } from 'bootstrap-ng/forms';
import { BsLiveAnnouncer } from 'bootstrap-ng/util';
import {
  BsComboboxMenu,
  BsComboboxNoResults,
  BsComboboxOption,
  provideBsComboboxConfig,
} from './combobox';
import { BsComboboxInput } from './combobox-input';

const IMPORTS = [
  ReactiveFormsModule,
  BsComboboxInput,
  BsComboboxMenu,
  BsComboboxOption,
  BsComboboxNoResults,
  BsFormField,
  BsFormLabel,
];

@Component({
  imports: IMPORTS,
  template: `
    <div bsFormField>
      <label bsFormLabel>Language</label>
      <div
        bsComboboxInput
        name="language"
        placeholder="Choose a language"
        [menu]="menu"
        [multiple]="multiple()"
        [allowCustom]="allowCustom()"
        [createOnBlur]="createOnBlur()"
        [separator]="separator()"
        [maxItems]="maxItems()"
        [formControl]="language"></div>
      <div bsComboboxMenu #menu="bsComboboxMenu">
        <button bsComboboxOption value="en">English</button>
        <button bsComboboxOption value="fr">French</button>
        <button bsComboboxOption value="ja">Japanese</button>
        <button bsComboboxOption value="de" disabled>German</button>
        <div bsComboboxNoResults>No results</div>
      </div>
    </div>
    <button type="button" id="outside">Outside</button>
  `,
})
class Host {
  readonly multiple = signal(false);
  readonly allowCustom = signal(false);
  readonly createOnBlur = signal(false);
  readonly separator = signal<string | null>(null);
  readonly maxItems = signal<number | null>(null);
  language = new FormControl<unknown>(null);
}

function key(target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

describe('BsComboboxInput', () => {
  interface Setup {
    multiple?: boolean;
    allowCustom?: boolean;
    createOnBlur?: boolean;
    separator?: string;
    maxItems?: number;
  }

  async function setup(init: Setup = {}) {
    const fixture = TestBed.createComponent(Host);
    const host = fixture.componentInstance;
    if (init.multiple) {
      host.multiple.set(true);
      host.language.setValue([]);
    }
    host.allowCustom.set(!!init.allowCustom);
    host.createOnBlur.set(!!init.createOnBlur);
    host.separator.set(init.separator ?? null);
    host.maxItems.set(init.maxItems ?? null);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const field = root.querySelector<HTMLElement>('[bsComboboxInput]')!;
    const input = field.querySelector<HTMLInputElement>('input.combobox-input')!;
    const menu = root.querySelector<HTMLElement>('[bsComboboxMenu]')!;
    const options = Array.from(menu.querySelectorAll<HTMLButtonElement>('[bsComboboxOption]'));
    const type = async (text: string) => {
      input.focus();
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
    };
    const press = async (target: Element, name: string, init: KeyboardEventInit = {}) => {
      const event = key(target, name, init);
      await fixture.whenStable();
      return event;
    };
    const chips = () => Array.from(field.querySelectorAll<HTMLElement>('.chip'));
    return { fixture, host, root, field, input, menu, options, type, press, chips };
  }

  it('keeps the menu at least as wide as the field, not only its text input', async () => {
    const { fixture, field, input, menu } = await setup({ multiple: true });
    field.style.width = '400px';
    input.style.width = '100px';
    input.click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(menu.style.minWidth).toBe('400px'));
  });

  it('renders Bootstrap’s editable combobox markup', async () => {
    const { field, input, menu, root } = await setup();
    expect(field.classList).toContain('combobox');
    expect(input.className).toContain('form-control');
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.placeholder).toBe('Choose a language');
    const listbox = menu.querySelector('[role="listbox"]')!;
    expect(input.getAttribute('aria-controls')).toBe(listbox.id);
    const label = root.querySelector('label')!;
    expect(label.htmlFor).toBe(input.id);
    expect(listbox.getAttribute('aria-labelledby')).toBe(label.id);
  });

  it('filters the options as you type without selecting one', async () => {
    const { input, menu, options, type, host } = await setup();
    await type('fre');
    expect(menu.classList).toContain('show');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(options.map((o) => o.classList.contains('d-none'))).toEqual([true, false, true, true]);
    expect(host.language.value).toBeNull();

    await type('zz');
    expect(menu.querySelector('[bsComboboxNoResults]')!.classList).not.toContain('d-none');
  });

  it('highlights options with the arrow keys and selects with Enter', async () => {
    const { input, menu, options, press, host } = await setup();
    input.focus();
    await press(input, 'ArrowDown');
    expect(menu.classList).toContain('show');
    expect(options[0].classList).toContain('active');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id);
    expect(document.activeElement).toBe(input);

    await press(input, 'ArrowDown');
    await press(input, 'ArrowDown');
    // The disabled option is skipped and the highlight wraps.
    await press(input, 'ArrowDown');
    expect(options[0].classList).toContain('active');
    await press(input, 'ArrowUp');
    expect(options[2].classList).toContain('active');

    const enter = await press(input, 'Enter');
    expect(enter.defaultPrevented).toBe(true);
    expect(host.language.value).toBe('ja');
    expect(input.value).toBe('Japanese');
    expect(menu.classList).not.toContain('show');
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);

    // Reopening highlights the selected option.
    await press(input, 'ArrowDown');
    expect(options[2].classList).toContain('active');
  });

  it('selects an option on click and keeps focus in the field', async () => {
    const { input, options, fixture, host } = await setup();
    input.focus();
    input.click();
    await fixture.whenStable();
    const mousedown = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    options[1].dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);
    options[1].click();
    await fixture.whenStable();
    expect(host.language.value).toBe('fr');
    expect(input.value).toBe('French');
    expect(options[1].getAttribute('aria-selected')).toBe('true');
  });

  it('clears a selected value when it is edited', async () => {
    const { input, type, press, host, fixture } = await setup();
    host.language.setValue('en');
    await fixture.whenStable();
    expect(input.value).toBe('English');
    await type('Eng');
    expect(host.language.value).toBeNull();

    // Escape closes the menu, then drops the typed text.
    await press(input, 'Escape');
    expect(input.value).toBe('Eng');
    await press(input, 'Escape');
    expect(input.value).toBe('');
  });

  it('commits a typed option label with Enter only with allowCustom', async () => {
    const { input, type, press, host } = await setup();
    await type('french');
    await press(input, 'Enter');
    expect(host.language.value).toBeNull();

    host.allowCustom.set(true);
    await type('french');
    await press(input, 'Enter');
    expect(host.language.value).toBe('fr');
    await type('Klingon');
    await press(input, 'Enter');
    expect(host.language.value).toBe('Klingon');
    expect(input.value).toBe('Klingon');
  });

  it('forgets unfinished text and marks the control touched when focus leaves', async () => {
    const { root, type, host, fixture } = await setup();
    await type('Fre');
    expect(host.language.touched).toBe(false);
    root.querySelector<HTMLButtonElement>('#outside')!.focus();
    await fixture.whenStable();
    expect(host.language.touched).toBe(true);
    expect(host.language.value).toBeNull();
    expect(root.querySelector<HTMLInputElement>('.combobox-input')!.value).toBe('');
  });

  it('submits the value with a native form', async () => {
    const { field, host, fixture } = await setup();
    host.language.setValue('ja');
    await fixture.whenStable();
    const hidden = Array.from(field.querySelectorAll<HTMLInputElement>('input[type="hidden"]'));
    expect(hidden.map((i) => [i.name, i.value])).toEqual([['language', 'ja']]);
  });

  it('follows the form control’s disabled state', async () => {
    const { field, input, host, fixture } = await setup();
    host.language.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    expect(field.classList).toContain('disabled');
  });

  describe('multiple', () => {
    it('shows selected values as chips and keeps the menu open', async () => {
      const { field, input, menu, options, press, chips, host } = await setup({ multiple: true });
      expect(field.classList).toContain('combobox-control');
      expect(input.className).toContain('form-ghost');
      expect(menu.querySelector('[role="listbox"]')!.getAttribute('aria-multiselectable')).toBe(
        'true',
      );

      input.focus();
      await press(input, 'ArrowDown');
      await press(input, 'Enter');
      await press(input, 'ArrowDown');
      await press(input, 'Enter');
      expect(host.language.value).toEqual(['en', 'fr']);
      expect(menu.classList).toContain('show');
      expect(chips().map((c) => c.textContent.trim())).toEqual(['English', 'French']);
      expect(chips()[0].getAttribute('role')).toBe('group');
      expect(chips()[0].getAttribute('aria-label')).toBe('English');
      expect(chips()[0].querySelector('button')!.getAttribute('aria-label')).toBe('Remove English');
      expect(options[0].getAttribute('aria-selected')).toBe('true');

      // Choosing a selected option again removes it.
      options[0].click();
      await new Promise((resolve) => setTimeout(resolve));
      expect(host.language.value).toEqual(['fr']);
    });

    it('clears the typed text after a selection', async () => {
      const { input, type, press, host } = await setup({ multiple: true });
      await type('jap');
      await press(input, 'ArrowDown');
      await press(input, 'Enter');
      expect(host.language.value).toEqual(['ja']);
      expect(input.value).toBe('');
    });

    it('removes chips from the keyboard', async () => {
      const { input, press, chips, host, fixture } = await setup({ multiple: true });
      host.language.setValue(['en', 'fr', 'ja']);
      await fixture.whenStable();
      input.focus();

      await press(input, 'Backspace');
      expect(document.activeElement).toBe(chips()[2]);
      expect(chips()[2].classList).toContain('active');
      expect(chips()[2].getAttribute('aria-description')).toBe('Selected for removal');

      await press(chips()[2], 'ArrowLeft', { shiftKey: true });
      expect(chips().map((c) => c.classList.contains('active'))).toEqual([false, true, true]);

      await press(chips()[1], 'Delete');
      await new Promise((resolve) => setTimeout(resolve));
      expect(host.language.value).toEqual(['en']);
      expect(document.activeElement).toBe(input);
    });

    it('selects every chip with Ctrl+A and returns to the field with End', async () => {
      const { input, press, chips, host, fixture } = await setup({ multiple: true });
      host.language.setValue(['en', 'fr']);
      await fixture.whenStable();
      input.focus();
      // With Caps Lock on, the key is 'A'.
      await press(input, 'A', { ctrlKey: true });
      expect(chips().every((c) => c.classList.contains('active'))).toBe(true);
      expect(document.activeElement).toBe(chips()[0]);

      await press(chips()[0], 'Home');
      expect(chips().map((c) => c.classList.contains('active'))).toEqual([true, false]);
      await press(chips()[0], 'End', { shiftKey: true });
      expect(chips().every((c) => c.classList.contains('active'))).toBe(true);
      await press(chips()[1], 'End');
      expect(document.activeElement).toBe(input);
      expect(chips().some((c) => c.classList.contains('active'))).toBe(false);
    });

    it('moves between chips with the arrow keys and back to the field', async () => {
      const { input, press, chips, host, fixture } = await setup({ multiple: true });
      host.language.setValue(['en', 'fr', 'ja']);
      await fixture.whenStable();
      input.focus();
      await press(input, 'ArrowLeft');
      expect(document.activeElement).toBe(chips()[2]);
      await press(chips()[2], 'ArrowLeft');
      await press(chips()[1], 'ArrowLeft');
      await press(chips()[0], 'ArrowLeft');
      expect(document.activeElement).toBe(chips()[0]);
      await press(chips()[0], 'ArrowRight');
      expect(document.activeElement).toBe(chips()[1]);
      await press(chips()[1], 'A', { metaKey: true });
      expect(chips().every((c) => c.classList.contains('active'))).toBe(true);
      await press(chips()[1], 'Escape');
      expect(document.activeElement).toBe(input);

      // Backspace removes the clicked chip and selects the one that takes its place.
      chips()[0].click();
      await fixture.whenStable();
      await press(chips()[0], 'Backspace');
      await new Promise((resolve) => setTimeout(resolve));
      expect(host.language.value).toEqual(['fr', 'ja']);
      expect(document.activeElement).toBe(chips()[0]);
    });

    it('announces added and removed values with translated texts', async () => {
      TestBed.configureTestingModule({
        providers: [
          provideBsComboboxConfig({
            addedText: (labels) => `${labels.join(', ')} ajouté`,
            removedText: () => '',
          }),
        ],
      });
      const { fixture, host } = await setup({ multiple: true });
      const combobox = fixture.debugElement
        .query(
          (el) =>
            el.nativeElement instanceof HTMLElement &&
            el.nativeElement.matches('[bsComboboxInput]'),
        )
        .injector.get(BsComboboxInput);
      const announce = vi.spyOn(TestBed.inject(BsLiveAnnouncer), 'announce');
      combobox.add('fr');
      await fixture.whenStable();
      combobox.removeValue('fr');
      await fixture.whenStable();
      expect(host.language.value).toEqual([]);
      expect(announce.mock.calls.map(([message]) => message)).toEqual(['French ajouté']);
    });

    it('selects, adds, removes and clears values from code', async () => {
      const { fixture, host } = await setup({ multiple: true });
      const combobox = fixture.debugElement
        .query(
          (el) =>
            el.nativeElement instanceof HTMLElement &&
            el.nativeElement.matches('[bsComboboxInput]'),
        )
        .injector.get(BsComboboxInput);
      const announce = vi.spyOn(TestBed.inject(BsLiveAnnouncer), 'announce');
      expect(combobox.add('en')).toBe(true);
      expect(announce).toHaveBeenLastCalledWith('Added English');
      expect(combobox.add('en')).toBe(false);
      combobox.select('fr');
      combobox.select('en');
      expect(host.language.value).toEqual(['fr']);
      expect(combobox.removeValue('ja')).toBe(false);
      expect(combobox.removeValue('fr')).toBe(true);
      combobox.select('ja');
      combobox.clear();
      expect(host.language.value).toEqual([]);

      combobox.toggle();
      await fixture.whenStable();
      expect(combobox.isOpen()).toBe(true);
      combobox.toggle();
      await fixture.whenStable();
      expect(combobox.isOpen()).toBe(false);
    });

    it('removes a chip with its button', async () => {
      const { chips, host, fixture } = await setup({ multiple: true });
      host.language.setValue(['en', 'fr']);
      await fixture.whenStable();
      chips()[0].querySelector('button')!.click();
      await fixture.whenStable();
      expect(host.language.value).toEqual(['fr']);
    });

    it('highlights chips with the pointer', async () => {
      const { chips, host, fixture } = await setup({ multiple: true });
      host.language.setValue(['en', 'fr', 'ja']);
      await fixture.whenStable();
      chips()[0].click();
      await fixture.whenStable();
      chips()[2].dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
      await fixture.whenStable();
      expect(chips().every((c) => c.classList.contains('active'))).toBe(true);
      chips()[1].dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
      await fixture.whenStable();
      expect(chips().map((c) => c.classList.contains('active'))).toEqual([true, false, true]);
    });

    it('submits one hidden input per value', async () => {
      const { field, host, fixture } = await setup({ multiple: true });
      host.language.setValue(['en', 'ja']);
      await fixture.whenStable();
      const hidden = Array.from(field.querySelectorAll<HTMLInputElement>('input[type="hidden"]'));
      expect(hidden.map((i) => i.value)).toEqual(['en', 'ja']);
    });

    it('limits the number of values with maxItems', async () => {
      const { input, options, press, host, fixture } = await setup({
        multiple: true,
        maxItems: 2,
      });
      host.language.setValue(['en', 'fr']);
      await fixture.whenStable();
      expect(options[2].disabled).toBe(true);
      expect(options[0].disabled).toBe(false);
      input.focus();
      await press(input, 'ArrowDown');
      await press(input, 'ArrowDown');
      await press(input, 'ArrowDown');
      expect(options[2].classList).not.toContain('active');
    });

    it('accepts free entry split by the separator', async () => {
      const { input, type, press, host, chips } = await setup({
        multiple: true,
        allowCustom: true,
        separator: ',',
      });
      await type('design, french,');
      expect(host.language.value).toEqual(['design', 'fr']);
      expect(input.value).toBe('');
      await type('music');
      await press(input, 'Enter');
      expect(host.language.value).toEqual(['design', 'fr', 'music']);
      // Repeated text reuses the existing value.
      await type('Design');
      await press(input, 'Enter');
      expect(host.language.value).toEqual(['design', 'fr', 'music']);
      expect(chips().map((c) => c.textContent.trim())).toEqual(['design', 'French', 'music']);
    });

    it('adds unfinished text on blur with createOnBlur', async () => {
      const { root, type, host, fixture } = await setup({
        multiple: true,
        allowCustom: true,
        createOnBlur: true,
      });
      await type('Rust');
      root.querySelector<HTMLButtonElement>('#outside')!.focus();
      await fixture.whenStable();
      expect(host.language.value).toEqual(['Rust']);
    });
  });

  describe('edge cases', () => {
    function instance(fixture: { debugElement: import('@angular/core').DebugElement }) {
      return fixture.debugElement
        .query(
          (el) =>
            el.nativeElement instanceof HTMLElement &&
            el.nativeElement.matches('[bsComboboxInput]'),
        )
        .injector.get(BsComboboxInput);
    }

    it('closes the menu with Escape, then drops the typed text', async () => {
      const { root, input, menu, type, press } = await setup({ multiple: true });
      const outer = vi.fn();
      root.addEventListener('keydown', outer);
      await type('fre');
      expect(menu.classList).toContain('show');

      const first = await press(input, 'Escape');
      expect(first.defaultPrevented).toBe(true);
      expect(menu.classList).not.toContain('show');
      // A surrounding dialog stays open.
      expect(outer).not.toHaveBeenCalled();
      expect(input.value).toBe('fre');

      const second = await press(input, 'Escape');
      expect(second.defaultPrevented).toBe(true);
      expect(outer).toHaveBeenCalledTimes(1);
      expect(input.value).toBe('');

      expect((await press(input, 'Escape')).defaultPrevented).toBe(false);
    });

    it('ignores keys while an input method is composing', async () => {
      const { input, options, press, host } = await setup();
      input.focus();
      await press(input, 'ArrowDown');
      expect(options[0].classList).toContain('active');
      await press(input, 'Enter', { isComposing: true });
      // Safari ends the composition before the keydown.
      const init = { keyCode: 229 };
      await press(input, 'Enter', init);
      expect(host.language.value).toBeNull();

      const onParent = vi.fn();
      input.parentElement!.addEventListener('keydown', onParent);
      await press(input, 'Escape', { isComposing: true });
      await press(input, 'Escape', init);
      expect(options[0].classList).toContain('active');
      expect(onParent).not.toHaveBeenCalled();
    });

    it('starts the highlight at the selected option, or the last one with ArrowUp', async () => {
      const { fixture, input, options, press, host } = await setup();
      input.focus();
      await press(input, 'ArrowUp');
      expect(options[2].classList).toContain('active');
      await press(input, 'Escape');

      host.language.setValue('fr');
      await fixture.whenStable();
      await press(input, 'ArrowUp');
      expect(options[1].classList).toContain('active');
    });

    it('highlights nothing when the search hides every option', async () => {
      const { input, menu, type, press } = await setup();
      await type('zz');
      const event = await press(input, 'ArrowDown');
      expect(event.defaultPrevented).toBe(true);
      expect(menu.querySelector('.active')).toBeNull();
      expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    });

    it('does nothing from code or the keyboard while disabled', async () => {
      const { fixture, input, menu, press, host } = await setup();
      const combobox = instance(fixture);
      host.language.disable();
      await fixture.whenStable();
      combobox.select('en');
      expect(combobox.add('fr')).toBe(false);
      combobox.show();
      await press(input, 'ArrowDown');
      expect(menu.classList).not.toContain('show');
      expect(host.language.value).toBeNull();
    });

    it('returns false from removeValue() for a value it could not remove', async () => {
      const { fixture, host } = await setup({ multiple: true });
      const combobox = instance(fixture);
      host.language.setValue(['en', 'de', 'fr']);
      await fixture.whenStable();
      // German is a disabled option, so its chip can't be removed.
      expect(combobox.removeValue('de')).toBe(false);
      expect(host.language.value).toEqual(['en', 'de', 'fr']);
      host.language.disable();
      await fixture.whenStable();
      expect(combobox.removeValue('en')).toBe(false);
      expect(host.language.value).toEqual(['en', 'de', 'fr']);
    });

    it('replaces the value with add() when single', async () => {
      const { fixture, input, host } = await setup();
      const combobox = instance(fixture);
      expect(combobox.add('fr')).toBe(true);
      await fixture.whenStable();
      expect(host.language.value).toBe('fr');
      expect(input.value).toBe('French');
      expect(combobox.add('fr')).toBe(false);
    });

    it('treats a value that is not an array as empty when multiple', async () => {
      const { fixture, chips, host } = await setup({ multiple: true });
      host.language.setValue('en');
      await fixture.whenStable();
      expect(chips()).toHaveLength(0);
      expect(instance(fixture).isSelected('en')).toBe(false);
    });

    it('announces every value the separator adds together', async () => {
      const { type, host } = await setup({ multiple: true, allowCustom: true, separator: ',' });
      const announce = vi.spyOn(TestBed.inject(BsLiveAnnouncer), 'announce');
      await type('design, french, music');
      expect(host.language.value).toEqual(['design', 'fr']);
      expect(announce.mock.calls.map(([message]) => message)).toEqual(['Added design, French']);
    });

    it('splits pasted lines like the separator', async () => {
      const { fixture, input, host } = await setup({
        multiple: true,
        allowCustom: true,
        separator: ',',
      });
      input.focus();
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', 'design\r\nfrench\nmus');
      const event = new ClipboardEvent('paste', { clipboardData, cancelable: true });
      input.dispatchEvent(event);
      await fixture.whenStable();
      expect(event.defaultPrevented).toBe(true);
      expect(host.language.value).toEqual(['design', 'fr']);
      expect(input.value).toBe('mus');
    });

    it('lets the browser paste a single line', async () => {
      const { input } = await setup({ multiple: true, allowCustom: true, separator: ',' });
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', 'design');
      const event = new ClipboardEvent('paste', { clipboardData, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });

    it('keeps text the separator splits off when it matches no option', async () => {
      const { input, type, host } = await setup({ multiple: true, separator: ',' });
      await type('french, ,rust,ja');
      expect(host.language.value).toEqual(['fr']);
      expect(input.value).toBe('rust,ja');
    });

    it('keeps the typed text while focus moves into the menu', async () => {
      const { fixture, input, options, type, host } = await setup({
        multiple: true,
        allowCustom: true,
        createOnBlur: true,
      });
      await type('Rust');
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: options[0] }));
      await fixture.whenStable();
      expect(host.language.value).toEqual([]);
      expect(host.language.touched).toBe(false);
      expect(input.value).toBe('Rust');
    });

    it('skips chips of disabled options when selecting and removing', async () => {
      const { fixture, input, press, chips, host } = await setup({ multiple: true });
      host.language.setValue(['en', 'de', 'fr']);
      await fixture.whenStable();
      expect(chips()[1].classList).toContain('disabled');
      expect(chips()[1].getAttribute('aria-disabled')).toBe('true');
      expect(chips()[1].querySelector('button')!.disabled).toBe(true);

      chips()[1].click();
      await fixture.whenStable();
      expect(chips().some((c) => c.classList.contains('active'))).toBe(false);

      chips()[0].click();
      await fixture.whenStable();
      chips()[2].dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
      await fixture.whenStable();
      expect(chips().map((c) => c.classList.contains('active'))).toEqual([true, false, true]);

      // Ctrl+click toggles a chip out of the selection.
      chips()[2].dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
      await fixture.whenStable();
      expect(chips().map((c) => c.classList.contains('active'))).toEqual([true, false, false]);

      input.focus();
      await press(input, 'a', { ctrlKey: true });
      expect(chips().map((c) => c.classList.contains('active'))).toEqual([true, false, true]);
      await press(chips()[0], 'Backspace');
      await new Promise((resolve) => setTimeout(resolve));
      expect(host.language.value).toEqual(['de']);
      expect(document.activeElement).toBe(chips()[0]);

      // Only the disabled chip is left: Backspace on it removes nothing.
      await press(chips()[0], 'Backspace');
      await new Promise((resolve) => setTimeout(resolve));
      expect(host.language.value).toEqual(['de']);
    });

    it('never selects the chip of a disabled option for removal', async () => {
      const { fixture, input, press, chips, host } = await setup({ multiple: true });
      host.language.setValue(['en', 'de', 'fr']);
      await fixture.whenStable();
      const active = () => chips().map((c) => c.classList.contains('active'));

      // Removing a chip focuses the disabled one that takes its place.
      await press(chips()[0], 'Backspace');
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
      expect(host.language.value).toEqual(['de', 'fr']);
      expect(document.activeElement).toBe(chips()[0]);
      expect(active()).toEqual([false, false]);
      expect(chips()[0].hasAttribute('aria-description')).toBe(false);

      // Arrow keys move onto it without selecting it.
      await press(chips()[1], 'ArrowLeft');
      expect(document.activeElement).toBe(chips()[0]);
      expect(active()).toEqual([false, false]);

      // Backspace in the empty field moves to a disabled last chip without selecting it.
      host.language.setValue(['fr', 'de']);
      await fixture.whenStable();
      input.focus();
      await press(input, 'Backspace');
      expect(document.activeElement).toBe(chips()[1]);
      expect(active()).toEqual([false, false]);
    });

    it('leaves arrow keys with Alt, Ctrl or Cmd to the browser', async () => {
      const { fixture, input, chips, host } = await setup({ multiple: true });
      host.language.setValue(['en', 'fr', 'ja']);
      await fixture.whenStable();
      input.focus();
      input.setSelectionRange(0, 0);
      for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
        expect(key(input, 'ArrowLeft', { [modifier]: true }).defaultPrevented).toBe(false);
      }
      await fixture.whenStable();
      expect(document.activeElement).toBe(input);

      chips()[1].focus();
      for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
        for (const name of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
          expect(key(chips()[1], name, { [modifier]: true }).defaultPrevented).toBe(false);
        }
      }
      await fixture.whenStable();
      expect(document.activeElement).toBe(chips()[1]);
      expect(chips().some((chip) => chip.classList.contains('active'))).toBe(false);
    });

    it('swaps the arrow keys between chips in right-to-left layouts', async () => {
      const { fixture, field, input, press, chips, host } = await setup({ multiple: true });
      field.dir = 'rtl';
      host.language.setValue(['en', 'fr']);
      await fixture.whenStable();
      input.focus();
      input.setSelectionRange(0, 0);
      await press(input, 'ArrowLeft');
      expect(document.activeElement).toBe(input);
      await press(input, 'ArrowRight');
      expect(document.activeElement).toBe(chips()[1]);
      await press(chips()[1], 'ArrowRight');
      expect(document.activeElement).toBe(chips()[0]);
      await press(chips()[0], 'ArrowLeft');
      await press(chips()[1], 'ArrowLeft');
      expect(document.activeElement).toBe(input);
    });

    it('leaves the field alone when there are no chips to move to', async () => {
      const { input, press } = await setup({ multiple: true });
      input.focus();
      expect((await press(input, 'Backspace')).defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(input);
    });
  });
});

@Component({
  imports: [BsComboboxInput],
  template: `<div bsComboboxInput multiple allowCustom aria-label="Tags" [(value)]="tags"></div>`,
})
class FreeEntryHost {
  readonly tags = signal<unknown>([]);
}

@Component({
  imports: [BsComboboxInput, BsComboboxMenu, BsComboboxOption],
  template: `
    <div bsComboboxInput size="sm" placeholder="Fruit" [menu]="menu" [(value)]="fruit"></div>
    <div bsComboboxMenu #menu="bsComboboxMenu">
      <button bsComboboxOption value="apple">Apple</button>
    </div>
  `,
})
class SmallHost {
  readonly fruit = signal<unknown>(null);
}

describe('BsComboboxInput without a label', () => {
  it('names the listbox after its placeholder and sizes the field', async () => {
    const fixture = TestBed.createComponent(SmallHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input')!;
    expect(input.className).toContain('form-control-sm');
    expect(root.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe('Fruit');

    // Clicks on the field's padding focus the input.
    root.querySelector<HTMLElement>('[bsComboboxInput]')!.click();
    expect(document.activeElement).toBe(input);
  });
});

describe('BsComboboxInput without a menu', () => {
  it('accepts free entry with allowCustom', async () => {
    const fixture = TestBed.createComponent(FreeEntryHost);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    expect(input.getAttribute('aria-label')).toBe('Tags');
    expect(input.hasAttribute('aria-controls')).toBe(false);
    input.focus();
    input.value = 'angular';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    key(input, 'ArrowDown');
    key(input, 'Enter');
    await fixture.whenStable();
    expect(fixture.componentInstance.tags()).toEqual(['angular']);
  });
});

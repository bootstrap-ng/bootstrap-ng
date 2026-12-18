import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsTheme } from 'bootstrap-ng/util';
import { BsDualRange, BsDualRangeValue } from './dual-range';

@Component({
  imports: [ReactiveFormsModule, BsDualRange],
  template: `
    <div
      bsDualRange
      aria-label="Price"
      [min]="min()"
      max="100"
      [step]="step()"
      [minGap]="minGap()"
      [bubble]="bubble()"
      [formatter]="format"
      [theme]="theme()"
      [formControl]="price"></div>
  `,
})
class Host {
  readonly min = signal(0);
  readonly step = signal(1);
  readonly minGap = signal(10);
  readonly bubble = signal(false);
  readonly theme = signal<BsTheme | null>(null);
  price = new FormControl<BsDualRangeValue>([20, 80], { nonNullable: true });
  format = (value: number) => `$${value}`;
}

describe('BsDualRange', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('div[bsDualRange]');
    const [start, end] = Array.from(wrapper.querySelectorAll('input'));
    const style = (name: string) => wrapper.style.getPropertyValue(name);
    return { fixture, wrapper, start, end, style, host: fixture.componentInstance };
  }

  function slide(input: HTMLInputElement, value: number) {
    input.value = String(value);
    input.dispatchEvent(new Event('input'));
  }

  it('renders two range inputs filled between the thumbs', async () => {
    const { wrapper, start, end, style } = await setup();
    expect(wrapper.classList).toContain('form-range');
    expect(wrapper.getAttribute('role')).toBe('group');
    expect(start.classList).toContain('form-range-input');
    expect(start.value).toBe('20');
    expect(end.value).toBe('80');
    expect(start.getAttribute('aria-label')).toBe('Minimum');
    expect(end.getAttribute('aria-label')).toBe('Maximum');
    expect(style('--bs-range-start')).toBe('0.2');
    expect(style('--bs-range-fill')).toBe('0.8');
  });

  it('updates the form control when a thumb moves', async () => {
    const { fixture, start, end, style, host } = await setup();
    slide(start, 30);
    await fixture.whenStable();
    expect(host.price.value).toEqual([30, 80]);
    expect(style('--bs-range-start')).toBe('0.3');

    slide(end, 60);
    await fixture.whenStable();
    expect(host.price.value).toEqual([30, 60]);
    expect(style('--bs-range-fill')).toBe('0.6');
  });

  it('keeps the thumbs at least minGap apart', async () => {
    const { fixture, start, end, host } = await setup();
    slide(start, 95);
    await fixture.whenStable();
    expect(host.price.value).toEqual([70, 80]);
    expect(start.value).toBe('70');

    slide(end, 0);
    await fixture.whenStable();
    expect(host.price.value).toEqual([70, 80]);
    expect(end.value).toBe('80');

    host.minGap.set(0);
    await fixture.whenStable();
    slide(start, 80);
    await fixture.whenStable();
    expect(host.price.value).toEqual([80, 80]);
  });

  it('normalizes values set from code', async () => {
    const { fixture, start, end, style, host } = await setup();
    host.price.setValue([90, 10]);
    await fixture.whenStable();
    expect(start.value).toBe('10');
    expect(end.value).toBe('90');

    host.price.setValue([50, 55]);
    await fixture.whenStable();
    expect(start.value).toBe('45');
    expect(end.value).toBe('55');

    host.price.setValue([-20, 500]);
    await fixture.whenStable();
    expect(style('--bs-range-start')).toBe('0');
    expect(style('--bs-range-fill')).toBe('1');
  });

  it('puts the start thumb on top when it is near the end', async () => {
    const { fixture, start, end, host } = await setup();
    expect(end.classList).toContain('bs-dual-range-top');
    host.price.setValue([90, 100]);
    await fixture.whenStable();
    expect(start.classList).toContain('bs-dual-range-top');
    expect(end.classList).not.toContain('bs-dual-range-top');

    // Both thumbs at the same spot: the start thumb is the one under the pointer.
    host.minGap.set(0);
    host.price.setValue([100, 100]);
    await fixture.whenStable();
    const box = end.getBoundingClientRect();
    expect(document.elementFromPoint(box.right - 4, box.top + box.height / 2)).toBe(start);
  });

  it('moves the nearest thumb to a press on the track', async () => {
    const { fixture, wrapper, start, end, host } = await setup();
    const box = start.getBoundingClientRect();
    // The thumb centers are 8px in from each side of the track.
    const press = (ratio: number) =>
      wrapper.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          button: 0,
          clientX: box.left + 8 + ratio * (box.width - 16),
          clientY: box.top + box.height / 2,
        }),
      );

    press(0.1);
    await fixture.whenStable();
    expect(host.price.value).toEqual([10, 80]);
    expect(document.activeElement).toBe(start);

    press(0.95);
    await fixture.whenStable();
    expect(host.price.value).toEqual([10, 95]);
    expect(document.activeElement).toBe(end);
  });

  it('formats bubbles and the values read by screen readers', async () => {
    const { fixture, wrapper, start, end, host } = await setup();
    expect(wrapper.querySelector('.form-range-bubble')).toBeNull();
    expect(start.getAttribute('aria-valuetext')).toBe('$20');
    expect(end.getAttribute('aria-valuetext')).toBe('$80');

    host.bubble.set(true);
    await fixture.whenStable();
    const bubbles = Array.from(wrapper.querySelectorAll<HTMLElement>('.form-range-bubble'));
    expect(bubbles.map((bubble) => bubble.textContent?.trim())).toEqual(['$20', '$80']);
    expect(bubbles.map((bubble) => bubble.style.getPropertyValue('--bs-range-fill'))).toEqual([
      '0.2',
      '0.8',
    ]);
    expect(bubbles[0]?.getAttribute('aria-hidden')).toBe('true');
  });

  it('disables both thumbs with the form control', async () => {
    const { fixture, start, end, host } = await setup();
    host.price.disable();
    await fixture.whenStable();
    expect(start.disabled).toBe(true);
    expect(end.disabled).toBe(true);
  });

  it('marks the form control touched on blur', async () => {
    const { start, host } = await setup();
    start.dispatchEvent(new FocusEvent('blur'));
    expect(host.price.touched).toBe(true);
  });

  it('sets the theme class next to form-range', async () => {
    const { fixture, wrapper, host } = await setup();
    host.theme.set('success');
    await fixture.whenStable();
    expect(wrapper.classList).toContain('form-range');
    expect(wrapper.classList).toContain('theme-success');
  });

  it('snaps track presses to the step', async () => {
    const { fixture, wrapper, start, host } = await setup();
    host.step.set(25);
    await fixture.whenStable();
    const box = start.getBoundingClientRect();
    wrapper.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        button: 0,
        clientX: box.left + 8 + 0.3 * (box.width - 16),
        clientY: box.top + box.height / 2,
      }),
    );
    await fixture.whenStable();
    expect(host.price.value).toEqual([25, 80]);
  });
});

@Component({
  imports: [BsDualRange],
  template: `
    <div
      bsDualRange
      aria-label="Range"
      [dir]="dir()"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [minGap]="minGap()"
      [disabled]="disabled()"
      [style.--bs-range-thumb-width]="thumbWidth()"
      [(value)]="value"></div>
  `,
})
class ValueHost {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly min = signal(0);
  readonly max = signal(100);
  readonly step = signal(1);
  readonly minGap = signal(0);
  readonly disabled = signal(false);
  readonly thumbWidth = signal<string | null>(null);
  readonly value = signal<BsDualRangeValue>([20, 80]);
}

describe('BsDualRange track presses', () => {
  async function setup() {
    const fixture = TestBed.createComponent(ValueHost);
    await fixture.whenStable();
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('div[bsDualRange]');
    const [start, end] = Array.from(wrapper.querySelectorAll('input'));
    const host = fixture.componentInstance;
    /** Presses the track at `ratio` of its width, measured between thumb centers `inset` px in. */
    const press = (ratio: number, inset = 8, init: PointerEventInit = {}) => {
      const box = start.getBoundingClientRect();
      const event = new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: box.left + inset + ratio * (box.width - inset * 2),
        clientY: box.top + box.height / 2,
        ...init,
      });
      wrapper.dispatchEvent(event);
      return event;
    };
    return { fixture, wrapper, start, end, host, press };
  }

  it('ignores presses when disabled, with another button, or on a thumb input', async () => {
    const { fixture, start, host, press } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(press(0.1).defaultPrevented).toBe(false);
    expect(host.value()).toEqual([20, 80]);

    host.disabled.set(false);
    await fixture.whenStable();
    expect(press(0.1, 8, { button: 2 }).defaultPrevented).toBe(false);
    expect(host.value()).toEqual([20, 80]);

    const box = start.getBoundingClientRect();
    start.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: box.left + 10 }),
    );
    await fixture.whenStable();
    expect(host.value()).toEqual([20, 80]);

    expect(press(0.1).defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(host.value()).toEqual([10, 80]);
  });

  it('mirrors track presses in right-to-left layouts', async () => {
    const { fixture, end, host, press } = await setup();
    host.dir.set('rtl');
    await fixture.whenStable();
    // The left edge of an RTL track is its highest value.
    press(0.1);
    await fixture.whenStable();
    expect(host.value()).toEqual([20, 90]);
    expect(document.activeElement).toBe(end);
  });

  it('reads the thumb width from --bs-range-thumb-width in px, rem and em', async () => {
    const { fixture, start, host, press } = await setup();
    // A 40px thumb puts the thumb centers 20px in from each side. `em` is relative to the
    // input's own font size, which form controls don't inherit.
    document.documentElement.style.fontSize = '16px';
    start.style.fontSize = '16px';
    const values: Record<string, BsDualRangeValue> = {};
    for (const width of ['40px', '2.5rem', '2.5em']) {
      host.value.set([20, 80]);
      host.thumbWidth.set(width);
      await fixture.whenStable();
      press(0.5 - 0.25, 20);
      await fixture.whenStable();
      values[width] = host.value();
    }
    expect(values).toEqual({ '40px': [25, 80], '2.5rem': [25, 80], '2.5em': [25, 80] });
    document.documentElement.style.fontSize = '';
  });

  it('does nothing when the track is narrower than a thumb', async () => {
    const { fixture, host, press } = await setup();
    host.thumbWidth.set('5000px');
    await fixture.whenStable();
    expect(press(0.1).defaultPrevented).toBe(false);
    expect(host.value()).toEqual([20, 80]);
  });

  it('keeps decimal steps free of floating-point noise', async () => {
    const { fixture, start, host, press } = await setup();
    host.max.set(1);
    host.step.set(0.1);
    host.minGap.set(0.1);
    host.value.set([0.2, 0.8]);
    await fixture.whenStable();
    // 3 × 0.1 is 0.30000000000000004 in floating point.
    press(0.3);
    await fixture.whenStable();
    expect(host.value()).toEqual([0.3, 0.8]);
    // 0.8 − 0.1 is 0.7000000000000001.
    start.value = '0.8';
    start.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.value()).toEqual([0.7, 0.8]);
    expect(start.value).toBe('0.7');
  });

  it('keeps minGap for values off the step grid', async () => {
    const { fixture, start, end, host } = await setup();
    host.max.set(10);
    host.minGap.set(2);
    host.value.set([2.4, 5.4]);
    await fixture.whenStable();
    // The end thumb stops minGap above the start, not at the nearest whole number.
    end.value = '3';
    end.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.value()).toEqual([2.4, 4.4]);
    host.value.set([2.4, 5.6]);
    await fixture.whenStable();
    start.value = '5';
    start.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.value()).toEqual([3.6, 5.6]);
  });

  it('keeps track presses near the end on the step grid', async () => {
    const { fixture, end, host, press } = await setup();
    host.max.set(11);
    host.step.set(3);
    host.value.set([0, 3]);
    await fixture.whenStable();
    // 11 is not a step from 0, so the highest value is 9, as with the native input.
    press(1);
    await fixture.whenStable();
    expect(host.value()).toEqual([0, 9]);
    expect(end.value).toBe('9');
  });

  it('falls back to a step of 1 when step is not positive', async () => {
    const { fixture, host, press } = await setup();
    host.step.set(0);
    await fixture.whenStable();
    press(0.37);
    await fixture.whenStable();
    expect(host.value()).toEqual([37, 80]);
  });

  it('moves the start thumb when both meet and the press is below them', async () => {
    const { fixture, start, host, press } = await setup();
    host.value.set([50, 50]);
    await fixture.whenStable();
    press(0.3);
    await fixture.whenStable();
    expect(host.value()).toEqual([30, 50]);
    expect(document.activeElement).toBe(start);

    host.value.set([50, 50]);
    await fixture.whenStable();
    press(0.7);
    await fixture.whenStable();
    expect(host.value()).toEqual([50, 70]);
  });

  it('keeps the value when a press lands on a thumb value', async () => {
    const { fixture, host, press } = await setup();
    const before = host.value();
    press(0.2);
    await fixture.whenStable();
    expect(host.value()).toBe(before);
  });

  it('omits aria-valuetext without a formatter and handles an empty span', async () => {
    const { fixture, wrapper, start, end, host } = await setup();
    expect(start.hasAttribute('aria-valuetext')).toBe(false);
    expect(end.hasAttribute('aria-valuetext')).toBe(false);

    host.min.set(50);
    host.max.set(50);
    await fixture.whenStable();
    expect(wrapper.style.getPropertyValue('--bs-range-start')).toBe('0');
    expect(wrapper.style.getPropertyValue('--bs-range-fill')).toBe('0');
  });
});

describe('BsDualRange forms', () => {
  it('falls back to the full span when the form writes null', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.componentInstance;
    host.min.set(10);
    host.minGap.set(0);
    host.price.setValue(null as unknown as BsDualRangeValue);
    await fixture.whenStable();
    const [start, end] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('input'),
    );
    expect(start?.value).toBe('10');
    expect(end?.value).toBe('100');
  });
});

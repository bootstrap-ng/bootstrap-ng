import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { BsTheme, themeClass } from 'bootstrap-ng/util';
import { BS_RANGE_CONFIG } from './range';
import { BsValueControl } from './value-control';

/** Number of decimal places of a number, such as 2 for 0.25 and 3 for 1e-3. */
function decimalPlaces(value: number): number {
  const [digits = '', exponent = '0'] = String(value).split('e');
  const fraction = digits.split('.')[1]?.length ?? 0;
  return Math.max(fraction - Number(exponent), 0);
}

/** `a + b`, rounded to the decimals of its operands, so 0.8 − 0.1 gives 0.7. */
function add(a: number, b: number): number {
  const places = Math.max(decimalPlaces(a), decimalPlaces(b));
  return Number((a + b).toFixed(Math.min(places, 100)));
}

/** The value of a dual range: the start and end of the selected range. */
export type BsDualRangeValue = [start: number, end: number];

/**
 * A range slider with two thumbs, for picking a range such as a price band. The value is
 * a `[start, end]` pair: bind it with `[formControl]`, `[(ngModel)]`, `[formField]` or
 * `[(value)]`. The track between the thumbs is filled, and `minGap` keeps the thumbs
 * apart so they never cross.
 *
 * Each thumb is a native range input, so arrow keys, Page Up and Down, Home and End work
 * as usual. A click on the track moves the nearest thumb there. Label the group with
 * `aria-label` or `aria-labelledby`, and each thumb with `startLabel` and `endLabel`.
 *
 * ```html
 * <div bsDualRange aria-label="Price" min="0" max="500" [formControl]="price"></div>
 * ```
 */
@Component({
  selector: 'div[bsDualRange]',
  exportAs: 'bsDualRange',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsDualRange), multi: true },
  ],
  template: `
    @for (thumb of thumbs; track thumb) {
      <input
        type="range"
        class="form-range-input"
        [class.bs-dual-range-start]="thumb === 0"
        [class.bs-dual-range-top]="thumb === top()"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [value]="range()[thumb]"
        [disabled]="isDisabled()"
        [attr.aria-label]="thumb === 0 ? startLabel() : endLabel()"
        [attr.aria-valuetext]="valueText()[thumb]"
        (input)="onInput(thumb, $event)"
        (blur)="markTouched()" />
    }
    @if (bubble()) {
      @for (thumb of thumbs; track thumb) {
        <output
          class="form-range-bubble tooltip bs-tooltip-top show"
          aria-hidden="true"
          [style.--bs-range-fill]="ratios()[thumb]">
          <div class="tooltip-arrow"></div>
          <div class="tooltip-inner">{{ text()[thumb] }}</div>
        </output>
      }
    }
  `,
  // The thumbs are two range inputs on top of each other. Only their thumbs take the
  // pointer. Both tracks are transparent, and the host paints the track and the fill
  // between the thumbs once, under both inputs, so neither track covers the other thumb.
  styles: `
    :host {
      --bs-dual-range-from: calc(
        var(--bs-range-thumb-width) * 0.5 + var(--bs-range-start, 0) *
          (100% - var(--bs-range-thumb-width))
      );
      --bs-dual-range-to: calc(
        var(--bs-range-thumb-width) * 0.5 + var(--bs-range-fill, 0) *
          (100% - var(--bs-range-thumb-width))
      );
    }
    :host::before {
      position: absolute;
      inset-block-start: 50%;
      inset-inline: 0;
      block-size: var(--bs-range-track-height);
      content: '';
      background-color: var(--bs-range-track-bg);
      background-image: linear-gradient(
        var(--bs-range-track-fill-direction),
        transparent var(--bs-dual-range-from),
        var(--bs-range-track-fill-bg) var(--bs-dual-range-from),
        var(--bs-range-track-fill-bg) var(--bs-dual-range-to),
        transparent var(--bs-dual-range-to)
      );
      border-radius: var(--bs-range-track-border-radius);
      box-shadow: var(--bs-range-track-box-shadow);
      transform: translateY(-50%);
      cursor: var(--bs-range-track-cursor);
    }
    :host:has(.form-range-input:disabled)::before {
      --bs-range-track-fill-bg: var(--bs-range-track-disabled-bg);
    }
    @media (forced-colors: active) {
      :host::before {
        --bs-range-track-bg: Canvas;
        --bs-range-track-fill-bg: Highlight;
        --bs-range-track-disabled-bg: GrayText;
        forced-color-adjust: none;
        outline: 1px solid CanvasText;
      }
      .form-range-input::-webkit-slider-runnable-track {
        outline: none;
      }
      .form-range-input::-moz-range-track {
        outline: none;
      }
    }
    .form-range-input {
      /* Positioned, so z-index can raise either thumb above the other. */
      position: relative;
      /* A 24px target (WCAG 2.5.8), as the thumbs overlap the same track. */
      min-block-size: 1.5rem;
      pointer-events: none;
    }
    .form-range-input + .form-range-input {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
    }
    .bs-dual-range-top {
      z-index: 1;
    }
    .form-range-input::-webkit-slider-thumb {
      pointer-events: auto;
    }
    .form-range-input::-moz-range-thumb {
      pointer-events: auto;
    }
    .form-range-input:disabled::-webkit-slider-thumb {
      pointer-events: none;
    }
    .form-range-input:disabled::-moz-range-thumb {
      pointer-events: none;
    }
    .form-range-input::-webkit-slider-runnable-track {
      background: none;
      box-shadow: none;
    }
    .form-range-input::-moz-range-track {
      background: none;
      box-shadow: none;
    }
  `,
  host: {
    role: 'group',
    class: 'form-range',
    '[class]': 'themeClass()',
    '[style.--bs-range-start]': 'ratios()[0]',
    '[style.--bs-range-fill]': 'ratios()[1]',
    '(pointerdown)': 'onTrackPointer($event)',
  },
})
export class BsDualRange extends BsValueControl<BsDualRangeValue> {
  private readonly config = inject(BS_RANGE_CONFIG);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The `[start, end]` range. Supports two-way binding with `[(value)]`. */
  readonly value = model<BsDualRangeValue>([0, 100]);
  protected get emptyValue(): BsDualRangeValue {
    return [this.min(), this.max()];
  }

  /** Lowest value. */
  readonly min = input(0, { transform: numberAttribute });
  /** Highest value. */
  readonly max = input(100, { transform: numberAttribute });
  /** Step between values. */
  readonly step = input(1, { transform: numberAttribute });
  /** Smallest distance between the start and the end, so the thumbs never cross. */
  readonly minGap = input(0, { transform: numberAttribute });
  /** Shows a bubble with the value above each thumb. */
  readonly bubble = input(this.config.bubble ?? false, { transform: booleanAttribute });
  /** Formats the values in the bubbles and for screen readers. */
  readonly formatter = input<(value: number) => string>(this.config.formatter ?? String);
  /** Theme color of the fill and thumbs. Defaults to primary. */
  readonly theme = input<BsTheme | null>(null);
  /** Accessible name of the start thumb. */
  readonly startLabel = input('Minimum');
  /** Accessible name of the end thumb. */
  readonly endLabel = input('Maximum');

  protected readonly thumbs = [0, 1] as const;

  /** `minGap`, at most the whole span. */
  private readonly gap = computed(() =>
    Math.min(Math.max(this.minGap(), 0), Math.max(this.max() - this.min(), 0)),
  );

  /** Decimal places of `min`, `step` and `minGap`, to round away floating-point noise. */
  private readonly decimals = computed(() =>
    Math.max(...[this.min(), this.step(), this.gap()].map(decimalPlaces)),
  );

  /** The value, kept within `min` and `max` and at least `minGap` apart. */
  readonly range = computed<BsDualRangeValue>(() => {
    const [min, max] = [this.min(), this.max()];
    const gap = this.gap();
    const [rawStart, rawEnd] = this.value();
    const clamp = (value: number) => Math.min(Math.max(value, min), max);
    const end = clamp(Math.max(rawStart, rawEnd));
    const start = Math.min(clamp(Math.min(rawStart, rawEnd)), add(end, -gap));
    return start < min ? [min, add(min, gap)] : [start, end];
  });

  protected readonly ratios = computed(() => {
    const span = this.max() - this.min();
    return this.range().map((value) => (span > 0 ? (value - this.min()) / span : 0));
  });
  protected readonly themeClass = computed(() => themeClass(this.theme()));
  protected readonly text = computed(() => this.range().map((value) => this.formatter()(value)));
  protected readonly valueText = computed(() =>
    this.formatter() === String ? [null, null] : this.text(),
  );
  /**
   * The thumb drawn on top. When both sit at the same spot, the one that can still move
   * must be reachable: the start thumb near the end of the track, the end thumb elsewhere.
   */
  protected readonly top = computed(() => ((this.ratios()[0] ?? 0) > 0.5 ? 0 : 1));

  protected onInput(thumb: 0 | 1, event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = this.clampThumb(thumb, Number.parseFloat(target.value));
    // The browser has already moved the thumb, so put it back when the value was clamped.
    target.value = String(value);
    this.set(thumb, value);
  }

  /** Moves the thumb nearest to a press on the track and focuses it. */
  protected onTrackPointer(event: PointerEvent): void {
    const inputs = this.element.querySelectorAll('input');
    const first = inputs[0];
    if (
      this.isDisabled() ||
      !first ||
      event.button !== 0 ||
      event.target instanceof HTMLInputElement
    ) {
      return;
    }
    const box = first.getBoundingClientRect();
    const inset = this.thumbWidth(first) / 2;
    const width = box.width - inset * 2;
    if (width <= 0) {
      return;
    }
    const rtl = getComputedStyle(this.element).direction === 'rtl';
    let ratio = (event.clientX - box.left - inset) / width;
    ratio = Math.min(Math.max(rtl ? 1 - ratio : ratio, 0), 1);
    const step = this.step() > 0 ? this.step() : 1;
    const span = this.max() - this.min();
    // Stay on the step grid: when the span isn't a whole number of steps, the last step
    // below `max` is the highest value the thumbs can take, as with a native range input.
    const steps = Math.min(Math.round((ratio * span) / step), Math.floor(span / step + 1e-9));
    const raw = this.round(this.min() + steps * step);
    const [start, end] = this.range();
    const thumb: 0 | 1 =
      Math.abs(raw - start) < Math.abs(raw - end) || (raw < start && start === end) ? 0 : 1;
    this.set(thumb, this.clampThumb(thumb, raw));
    inputs[thumb]?.focus();
    event.preventDefault();
  }

  /** Width of the thumbs in pixels, from Bootstrap's `--bs-range-thumb-width`. */
  private thumbWidth(input: HTMLInputElement): number {
    const width = getComputedStyle(input).getPropertyValue('--bs-range-thumb-width').trim();
    const size = Number.parseFloat(width);
    if (Number.isNaN(size)) {
      return 16;
    }
    if (width.endsWith('rem')) {
      return (
        size *
        (Number.parseFloat(getComputedStyle(this.element.ownerDocument.documentElement).fontSize) ||
          16)
      );
    }
    if (width.endsWith('em')) {
      return size * (Number.parseFloat(getComputedStyle(input).fontSize) || 16);
    }
    return size;
  }

  private clampThumb(thumb: 0 | 1, value: number): number {
    const [start, end] = this.range();
    const gap = this.gap();
    return thumb === 0
      ? Math.max(this.min(), Math.min(value, add(end, -gap)))
      : Math.min(this.max(), Math.max(value, add(start, gap)));
  }

  /** Rounds sums such as 3 × 0.1 (0.30000000000000004) to the decimals of the inputs. */
  private round(value: number): number {
    return Number(value.toFixed(Math.min(this.decimals(), 100)));
  }

  private set(thumb: 0 | 1, value: number): void {
    const next: BsDualRangeValue = [...this.range()];
    next[thumb] = value;
    const current = this.value();
    if (next[0] !== current[0] || next[1] !== current[1]) {
      this.updateValue(next);
    }
  }
}

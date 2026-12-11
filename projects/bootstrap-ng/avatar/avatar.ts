import {
  afterEveryRender,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { BsTheme, themeClass } from 'bootstrap-ng/util';

/** Presence shown by a `bsAvatar` status indicator. */
export type BsAvatarStatus = 'online' | 'offline' | 'busy' | 'away';

/**
 * A user or entity as an image or initials. When the image fails to load, the
 * projected initials show instead.
 *
 * ```html
 * <span bsAvatar src="/users/ada.png" alt="Ada Lovelace" status="online">AL</span>
 * ```
 */
@Component({
  selector: 'span[bsAvatar], div[bsAvatar], a[bsAvatar]',
  host: {
    '[class]': 'classes()',
  },
  template: `
    @if (src() && !failed()) {
      <!-- eslint-disable-next-line @angular-eslint/template/prefer-ngsrc -- user images of unknown size, sized by CSS -->
      <img #img class="avatar-img" [src]="src()" [alt]="alt()" (error)="failed.set(true)" />
    } @else {
      <ng-content />
    }
    @if (status(); as status) {
      <span
        class="avatar-status"
        [class]="statusClass()"
        role="img"
        [attr.aria-label]="statusLabel() ?? defaultLabels[status]"></span>
    }
  `,
})
export class BsAvatar {
  /** Image URL. Leave it out to show the initials inside the element. */
  readonly src = input<string | null>(null);
  /** Text alternative of the image. */
  readonly alt = input('');
  /** Size of the avatar. */
  readonly size = input<'xs' | 'sm' | 'md' | 'lg' | 'xl'>('md');
  /** Theme color for initials. */
  readonly theme = input<BsTheme | null>(null);
  /** Uses a subtle background for initials. */
  readonly subtle = input(false, { transform: booleanAttribute });
  /** Presence indicator. */
  readonly status = input<BsAvatarStatus | null>(null);
  /** Accessible label of the status. Defaults to the status name, such as "Online". */
  readonly statusLabel = input<string | null>(null);

  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  private readonly img = viewChild<ElementRef<HTMLImageElement>>('img');
  protected readonly defaultLabels: Record<BsAvatarStatus, string> = {
    online: 'Online',
    offline: 'Offline',
    busy: 'Busy',
    away: 'Away',
  };

  protected readonly statusClass = computed(() => `status-${this.status() ?? ''}`);

  protected readonly classes = computed(() =>
    [
      'avatar',
      this.size() === 'md' ? '' : `avatar-${this.size()}`,
      this.subtle() ? 'avatar-subtle' : '',
      themeClass(this.theme()),
    ]
      .filter(Boolean)
      .join(' '),
  );

  /** The image address last checked for a failure that happened before hydration. */
  private checkedSrc: string | null = null;

  constructor() {
    // An image rendered on the server can fail before hydration adds the `error`
    // listener, and `error` isn't replayed, so look at the image after rendering.
    afterEveryRender({
      read: () => {
        const img = this.img()?.nativeElement;
        if (!img?.complete || img.naturalWidth > 0 || img.src === this.checkedSrc) {
          return;
        }
        this.checkedSrc = img.src;
        // SVGs without a size also have no natural width, but they decode.
        img.decode().catch(() => {
          if (img.isConnected && img.complete && img.naturalWidth === 0) {
            this.failed.set(true);
          }
        });
      },
    });
  }
}

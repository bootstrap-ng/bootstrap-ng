import { DOCUMENT } from '@angular/common';
import {
  EnvironmentProviders,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  Injectable,
  signal,
} from '@angular/core';

/**
 * A set of SVG icons. The resolver turns an icon's name and variant into the URL of its SVG
 * file, so icons load one at a time and no icon data ships in your bundle. Icons in `icons`
 * are bundled instead: they show at once, need no network and render on the server.
 */
export interface BsIconLibrary {
  /**
   * Returns the URL of the SVG file of an icon. `variant` is `null` when none is set. Leave it
   * out when every icon of the library is in `icons`.
   */
  resolver?: (name: string, variant: string | null) => string;
  /**
   * SVG markup of icons, by name, used before the resolver whatever the variant. Give each
   * variant its own name, such as `heart-fill`.
   */
  icons?: Readonly<Record<string, string>>;
}

/** Options of the built-in icon libraries. */
export interface BsIconLibraryOptions {
  /**
   * URL of the folder that holds the icon set's files, without a trailing slash. Defaults to
   * the npm package on jsDelivr. Point it at your own copy to self-host the icons.
   */
  baseUrl?: string;
  /** SVG markup of icons, by name, to bundle instead of loading. See `BsIconLibrary.icons`. */
  icons?: Readonly<Record<string, string>>;
}

/** Configuration passed to `provideBsIcons()`. */
export interface BsIconConfig {
  /** Name of the library that icons without a `library` use. Defaults to `'bootstrap'`. */
  defaultLibrary?: string;
  /** Libraries to add, or built-in ones to replace, by name. */
  libraries?: Record<string, BsIconLibrary>;
}

const JSDELIVR = 'https://cdn.jsdelivr.net/npm';

/**
 * [Bootstrap Icons](https://icons.getbootstrap.com/). Filled icons are separate names, such
 * as `heart-fill`.
 */
export function bootstrapIcons(options: BsIconLibraryOptions = {}): BsIconLibrary {
  const base = options.baseUrl ?? `${JSDELIVR}/bootstrap-icons@1.13.1/icons`;
  return {
    ...(options.icons && { icons: options.icons }),
    resolver: (name) => `${base}/${name}.svg`,
  };
}

/**
 * [Font Awesome Free](https://fontawesome.com/search?ic=free). Variants: `'solid'` (default),
 * `'regular'` and `'brands'`.
 */
export function fontAwesomeIcons(options: BsIconLibraryOptions = {}): BsIconLibrary {
  const base = options.baseUrl ?? `${JSDELIVR}/@fortawesome/fontawesome-free@7.3.1/svgs`;
  return {
    ...(options.icons && { icons: options.icons }),
    resolver: (name, variant) => `${base}/${variant ?? 'solid'}/${name}.svg`,
  };
}

/**
 * [Material Symbols](https://fonts.google.com/icons). Variants: `'outlined'` (default),
 * `'rounded'` and `'sharp'`. Filled icons end in `-fill`, such as `home-fill`.
 */
export function materialSymbols(options: BsIconLibraryOptions = {}): BsIconLibrary {
  const base = options.baseUrl ?? `${JSDELIVR}/@material-symbols/svg-400@0.47.5`;
  return {
    ...(options.icons && { icons: options.icons }),
    resolver: (name, variant) => `${base}/${variant ?? 'outlined'}/${name}.svg`,
  };
}

/**
 * [Modus Icons](https://modus-icons.trimble.com/). Variants: `'solid'` (default) and
 * `'outlined'`.
 */
export function modusIcons(options: BsIconLibraryOptions = {}): BsIconLibrary {
  const base = options.baseUrl ?? `${JSDELIVR}/@trimble-oss/modus-icons@1.21.0/dist`;
  return {
    ...(options.icons && { icons: options.icons }),
    resolver: (name, variant) => `${base}/modus-${variant ?? 'solid'}/svg/${name}.svg`,
  };
}

/**
 * [Phosphor Icons](https://phosphoricons.com/). Variants: `'regular'` (default), `'thin'`,
 * `'light'`, `'bold'`, `'fill'` and `'duotone'`.
 */
export function phosphorIcons(options: BsIconLibraryOptions = {}): BsIconLibrary {
  const base = options.baseUrl ?? `${JSDELIVR}/@phosphor-icons/core@2.1.1/assets`;
  return {
    ...(options.icons && { icons: options.icons }),
    resolver: (name, variant) =>
      !variant || variant === 'regular'
        ? `${base}/regular/${name}.svg`
        : `${base}/${variant}/${name}-${variant}.svg`,
  };
}

const BS_ICON_CONFIG = new InjectionToken<BsIconConfig>('BS_ICON_CONFIG');

/**
 * Sets the default icon library and adds icon libraries for the whole app.
 *
 * ```ts
 * providers: [provideBsIcons({ defaultLibrary: 'font-awesome' })]
 * ```
 */
export function provideBsIcons(config: BsIconConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: BS_ICON_CONFIG, useValue: config }]);
}

/**
 * The icon libraries that `bs-icon` loads from, and a cache of the icons it has loaded.
 * `bootstrap` (the default), `font-awesome`, `material`, `modus` and `phosphor` are built in.
 */
@Injectable({ providedIn: 'root' })
export class BsIconRegistry {
  private readonly config = inject(BS_ICON_CONFIG, { optional: true });
  private readonly document = inject(DOCUMENT);
  private readonly libraries = signal<Readonly<Record<string, BsIconLibrary>>>({
    bootstrap: bootstrapIcons(),
    'font-awesome': fontAwesomeIcons(),
    material: materialSymbols(),
    modus: modusIcons(),
    phosphor: phosphorIcons(),
    ...this.config?.libraries,
  });
  private readonly cache = new Map<string, Promise<SVGSVGElement>>();
  private readonly parsed = new Map<string, SVGSVGElement>();

  /** Name of the library that icons without a `library` use. */
  readonly defaultLibrary = signal(this.config?.defaultLibrary ?? 'bootstrap');

  /** Adds an icon library, or replaces the one with the same name. */
  register(name: string, library: BsIconLibrary): void {
    this.libraries.update((libraries) => ({ ...libraries, [name]: library }));
  }

  /**
   * Adds icons, as SVG markup by name, to a library, which is created when it doesn't exist.
   * These icons are bundled: they show at once, need no network and render on the server.
   */
  addIcons(library: string, icons: Readonly<Record<string, string>>): void {
    this.libraries.update((libraries) => ({
      ...libraries,
      [library]: { ...libraries[library], icons: { ...libraries[library]?.icons, ...icons } },
    }));
  }

  /** Returns the library registered under `name`, if any. */
  get(name: string): BsIconLibrary | undefined {
    return this.libraries()[name];
  }

  /**
   * Loads the SVG at `url` and returns a copy of it. Each URL is fetched once; scripts and
   * event handler attributes are removed.
   */
  async load(url: string): Promise<SVGSVGElement> {
    let svg = this.cache.get(url);
    if (!svg) {
      svg = fetchSvg(url);
      this.cache.set(url, svg);
      // Forget failures, so a later icon can try again.
      svg.catch(() => this.cache.delete(url));
    }
    return scopeIds((await svg).cloneNode(true) as SVGSVGElement);
  }

  /**
   * Parses SVG markup, such as an icon from a library's `icons`, and returns a copy of it,
   * cleaned like a loaded SVG. Works on the server too. Throws when the markup isn't an SVG.
   */
  parse(markup: string): SVGSVGElement {
    let svg = this.parsed.get(markup);
    if (!svg) {
      // A template's content is inert: nothing in it loads or runs while it is cleaned.
      const template = this.document.createElement('template');
      template.innerHTML = markup;
      const element = Array.from(template.content.childNodes).find(
        (node): node is Element => node.nodeType === 1,
      );
      svg = clean(element, 'Inline icon');
      this.parsed.set(markup, svg);
    }
    return scopeIds(svg.cloneNode(true) as SVGSVGElement);
  }
}

let scopeCount = 0;

/** Attributes that hold a list of ids. */
const ID_LIST_ATTRIBUTES = new Set([
  'aria-activedescendant',
  'aria-controls',
  'aria-describedby',
  'aria-details',
  'aria-errormessage',
  'aria-flowto',
  'aria-labelledby',
  'aria-owns',
]);

/**
 * Gives the ids in a copy of an SVG, such as of a gradient or a clip path, a suffix of
 * their own, and points the references at them. Ids are global in an HTML page: a
 * reference such as `url(#a)` finds the first element with that id, which may belong to
 * another icon, as minified icons often share ids, or sit in a hidden copy that doesn't
 * paint.
 */
function scopeIds(svg: SVGSVGElement): SVGSVGElement {
  const elements = Array.from(svg.querySelectorAll('[id]'));
  if (!elements.length) {
    return svg;
  }
  const suffix = `-bs-icon-${String(++scopeCount)}`;
  const ids = new Set(elements.map((element) => element.id));
  for (const element of elements) {
    element.id += suffix;
  }
  const scope = (value: string) =>
    value.replace(/url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g, (match, quote: string, id: string) =>
      ids.has(id) ? `url(${quote}#${id}${suffix}${quote})` : match,
    );
  for (const element of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
    for (const attribute of Array.from(element.attributes)) {
      const { name, value } = attribute;
      if (/(?:^|:)href$/i.test(name) && value.startsWith('#') && ids.has(value.slice(1))) {
        attribute.value = value + suffix;
      } else if (ID_LIST_ATTRIBUTES.has(name)) {
        // Such as aria-labelledby pointing at the icon's own <title>.
        attribute.value = value.replace(/\S+/g, (id) => (ids.has(id) ? id + suffix : id));
      } else if (value.includes('url(')) {
        attribute.value = scope(value);
      }
    }
    if (element.localName === 'style') {
      // `url(#id)` references and `#id` selectors.
      element.textContent = scope(element.textContent).replace(
        /#(-?[_a-zA-Z][\w-]*)(?![\w-])/g,
        (match, id: string) => (ids.has(id) ? `#${id}${suffix}` : match),
      );
    }
  }
  return svg;
}

async function fetchSvg(url: string): Promise<SVGSVGElement> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Icon ${url} failed to load (${String(response.status)}).`);
  }
  const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  return clean(doc.documentElement, `Icon ${url}`);
}

const UNSAFE_SVG_LOCAL_NAMES = new Set([
  'animate',
  'animatemotion',
  'animatetransform',
  'discard',
  'foreignobject',
  'handler',
  'script',
  'set',
]);

function characterFromCodePoint(code: number): string | null {
  if (!Number.isInteger(code) || code < 0 || code > 0x10_ffff) {
    return null;
  }
  try {
    return String.fromCodePoint(code);
  } catch {
    return null;
  }
}

/** Decodes a few attribute entities that browsers expand when matching URL schemes. */
function decodeAttributeEntities(value: string): string {
  return value
    .replace(
      /&#(\d+);/g,
      (entity, digits: string) => characterFromCodePoint(Number(digits)) ?? entity,
    )
    .replace(
      /&#x([0-9a-f]+);/gi,
      (entity, hex: string) => characterFromCodePoint(Number.parseInt(hex, 16)) ?? entity,
    );
}

function stripControls(value: string): string {
  return Array.from(value)
    .filter((char) => {
      const code = char.codePointAt(0) ?? 0;
      return code > 0x1f && (code < 0x7f || code > 0x9f);
    })
    .join('');
}

/** Normalizes a URL attribute so schemes hidden with entities or whitespace are visible. */
function normalizedUrlScheme(value: string): string {
  const decoded = stripControls(decodeAttributeEntities(value));
  return decoded.trim().toLowerCase().replace(/\s+/g, '');
}

function isUnsafeUrl(value: string): boolean {
  const scheme = normalizedUrlScheme(value);
  const scriptScheme = 'script:';
  return (
    scheme.startsWith(`java${scriptScheme}`) ||
    scheme.startsWith(`vb${scriptScheme}`) ||
    scheme.startsWith('data:text/html')
  );
}

/** Removes scripts and event handlers from an SVG, and sizes and colors it like text. */
function clean(svg: Element | undefined, description: string): SVGSVGElement {
  // Checked by name, since the server has no SVGSVGElement class.
  if (svg?.localName !== 'svg' || svg.namespaceURI !== 'http://www.w3.org/2000/svg') {
    throw new Error(`${description} is not an SVG.`);
  }
  for (const element of Array.from(svg.querySelectorAll('*'))) {
    if (UNSAFE_SVG_LOCAL_NAMES.has(element.localName.toLowerCase())) {
      element.remove();
    }
  }
  for (const element of [svg, ...Array.from(svg.querySelectorAll('*'))]) {
    for (const { name, value } of Array.from(element.attributes)) {
      if (/^on/i.test(name) || (/(?:^|:)href$/i.test(name) && isUnsafeUrl(value))) {
        element.removeAttribute(name);
      }
    }
  }
  // Size the icon by its container, and color it with the text color unless it sets its own.
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  if (!svg.hasAttribute('fill')) {
    svg.setAttribute('fill', 'currentColor');
  }
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg as SVGSVGElement;
}

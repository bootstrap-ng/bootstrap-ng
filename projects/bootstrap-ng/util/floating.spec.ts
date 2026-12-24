import { page } from 'vitest/browser';
import { autoPosition, BsPlacement, BsResponsivePlacement } from './floating';

describe('autoPosition with a responsive placement', () => {
  const root = document.documentElement;
  const { innerWidth, innerHeight } = window;
  let stop: (() => void) | undefined;
  let reference: HTMLElement;
  let floating: HTMLElement;

  function position(
    placement: BsResponsivePlacement,
    defaultPlacement: BsPlacement = 'bottom-start',
  ): void {
    stop = autoPosition(reference, floating, () => ({ placement, defaultPlacement, offset: 0 }));
  }

  const placed = () => floating.getAttribute('data-bs-placement');

  beforeEach(async () => {
    await page.viewport(500, 600);
    reference = document.createElement('div');
    reference.style.cssText = 'position: fixed; top: 250px; left: 200px; width: 50px; height: 50px';
    floating = document.createElement('div');
    floating.style.cssText = 'position: absolute; width: 40px; height: 40px';
    document.body.append(reference, floating);
  });

  afterEach(async () => {
    stop?.();
    reference.remove();
    floating.remove();
    root.style.removeProperty('--bs-breakpoint-md');
    await page.viewport(innerWidth, innerHeight);
  });

  it('follows the breakpoints as the window resizes', async () => {
    position('top md:end lg:bottom-start');
    await expect.poll(placed).toBe('top');
    await page.viewport(768, 600);
    await expect.poll(placed).toBe('right');
    await page.viewport(1100, 600);
    await expect.poll(placed).toBe('bottom-start');
    await page.viewport(767, 600);
    await expect.poll(placed).toBe('top');
  });

  it('uses the widest matching breakpoint whatever the order', async () => {
    await page.viewport(1100, 600);
    position('lg:left md:right top');
    await expect.poll(placed).toBe('left');
  });

  it('uses the default placement below the first breakpoint without a base placement', async () => {
    position('md:end', 'left');
    await expect.poll(placed).toBe('left');
    await page.viewport(768, 600);
    await expect.poll(placed).toBe('right');
  });

  it("reads customized breakpoints from Bootstrap's CSS variables", async () => {
    root.style.setProperty('--bs-breakpoint-md', '400px');
    position('top md:end');
    await expect.poll(placed).toBe('right');
  });
});

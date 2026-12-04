import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

let problems;
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (['error', 'assert'].includes(m.type())) problems.push(`console.${m.type()}: ${m.text()}`); });
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  await page.goto('/');
});
test.afterEach(() => expect(problems).toEqual([]));

const frame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const scrollToY = async (page, y) => { await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y); await frame(page); };


test('loads with no errors and no sideways scroll', async ({ page }) => {
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('has no serious accessibility violations', async ({ page }) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
});

test('every project opens and its text stays painted', async ({ page }) => {
  const pinned = await page.evaluate(() => matchMedia('(min-width: 1024px) and (min-height: 720px)').matches);
  const projects = await page.locator('.project').all();
  if (pinned) await scrollToY(page, await page.evaluate(() => document.querySelector('.stage').getBoundingClientRect().top + scrollY));
  for (const [k, project] of projects.entries()) {
    if (pinned) await page.locator('.tabs a').nth(k).click();
    else await project.scrollIntoViewIfNeeded();
    await expect(project).toHaveClass(/\bopen\b/);
  }
  const lost = await page.evaluate(() => {
    const clear = (s) => s.webkitTextFillColor === 'rgba(0, 0, 0, 0)';
    const clips = (s) => s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text';
    return [...document.querySelectorAll('.project-text *, .reveal')].filter((el) => {
      if (!clear(getComputedStyle(el)) || !el.textContent.trim()) return false;
      for (let a = el; a; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (clips(s)) return false;
        if (s.position !== 'static' || s.transform !== 'none') return true;
      }
      return true;
    }).map((el) => el.outerHTML.slice(0, 80));
  });
  expect(lost, 'text with a transparent fill that no background-clip: text paints').toEqual([]);
});

test('fuzzed scrolling and resizing keep the page consistent', async ({ page }) => {
  test.slow();
  const seed = Number(process.env.SEED ?? Math.floor(Math.random() * 2 ** 31));
  test.info().annotations.push({ type: 'seed', description: `rerun with SEED=${seed}` });
  let s = seed;
  const rand = () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;

  for (let i = 0; i < 40; i++) {
    const at = `seed ${seed}, step ${i}`;
    if (rand() < 0.15) {
      await page.setViewportSize({ width: 320 + Math.floor(rand() * 1600), height: 560 + Math.floor(rand() * 600) });
    }
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await scrollToY(page, Math.floor(rand() * max));

    const state = await page.evaluate(() => {
      const hero = getComputedStyle(document.querySelector('.hero'));
      const v = (name) => hero.getPropertyValue(name).trim();
      return {
        open: v('--open'), zoom: v('--zoom'), fade: v('--fade'), scale: v('--scale'),
        pinned: matchMedia('(min-width: 1024px) and (min-height: 720px)').matches,
        on: document.querySelectorAll('.project.on').length,
        current: document.querySelectorAll('.tabs a[aria-current="true"]').length,
      };
    });
    for (const name of ['open', 'zoom', 'fade']) {
      if (state[name] === '') continue;
      expect(+state[name], `${at}: --${name}`).toBeGreaterThanOrEqual(0);
      expect(+state[name], `${at}: --${name}`).toBeLessThanOrEqual(1);
    }
    if (state.scale !== '') expect(+state.scale, `${at}: --scale`).toBeGreaterThanOrEqual(1);
    if (state.pinned) {
      expect(state.on, `${at}: projects shown`).toBe(1);
      expect(state.current, `${at}: tabs marked current`).toBe(1);
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), { message: `${at}: sideways overflow once transitions settle`, timeout: 2000 }).toBeLessThanOrEqual(0);
  }
});

test('the lid only opens further as the page scrolls down', async ({ page }) => {
  const heroEnd = await page.evaluate(() => document.querySelector('.hero').offsetHeight);
  let last = -Infinity;
  for (let y = 0; y <= heroEnd; y += Math.ceil(heroEnd / 30)) {
    await scrollToY(page, y);
    const open = +(await page.evaluate(() => getComputedStyle(document.querySelector('.hero')).getPropertyValue('--open')) || 1);
    expect(open, `scrollY ${y}`).toBeGreaterThanOrEqual(last);
    last = open;
  }
});

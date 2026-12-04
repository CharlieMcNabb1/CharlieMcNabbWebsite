import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('index.html has no comments except a Source attribution', async () => {
  const html = await read('index.html');
  const comments = html.match(/<!--[\s\S]*?-->/g) ?? [];
  expect(comments.filter((c) => !/^<!-- ?Source: https:\/\/\S+ ?-->$/.test(c))).toEqual([]);
});

test('site.js pins the stage at the same breakpoint as style.css', async () => {
  const [js, css] = await Promise.all([read('site.js'), read('style.css')]);
  const query = js.match(/const pinned = matchMedia\('([^']+)'\)/)?.[1];
  expect(query).toBeTruthy();
  expect(css).toContain(`@media ${query} {`);
});

// Screenshots of every screen at iPhone size, from the web export.
// CI runs this. Locally: npx expo export --platform web, serve dist on 127.0.0.1:8081, then node scripts/shots.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:8081';
const OUT = 'shots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
let errors = 0;

async function scroll(page, testId, y) {
  await page.evaluate(
    ([id, top]) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (el) {
        el.scrollTop = top;
        el.dispatchEvent(new Event('scroll'));
      }
    },
    [testId, y],
  );
  await page.waitForTimeout(500);
}

async function step(name, fn) {
  try {
    await fn();
  } catch (e) {
    errors++;
    console.error('STEP FAILED', name, e.message);
  }
}

for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, colorScheme: scheme, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => {
    errors++;
    console.error('PAGE ERROR', e.message);
  });
  const shot = async (name) => {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/${scheme}-${name}.png` });
    console.log('saved', `${scheme}-${name}.png`);
  };

  await step('home', async () => {
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await shot('01-home');
    await scroll(page, 'home-scroll', 420);
    await shot('02-home-scrolled');
  });
  await step('plan', async () => {
    await page.goto(BASE + '/plan/sunday-trims-brixton', { waitUntil: 'networkidle' });
    await shot('03-plan');
    await page.getByText('Try 12.30 pm', { exact: true }).click();
    await shot('04-plan-if-you-save');
    await page.getByText('Save my terms', { exact: true }).click();
    await shot('05-plan-saved');
    await scroll(page, 'plan-scroll', 470);
    await shot('06-plan-scrolled');
    await page.getByText('Review your place', { exact: true }).click();
    await shot('07-happening');
    await page.getByText('Confirm my place', { exact: true }).click();
    await shot('08-your-place');
  });
  await step('veg', async () => {
    await page.goto(BASE + '/plan/veg-box-our-street', { waitUntil: 'networkidle' });
    await shot('09-veg');
    await page.getByText('£12', { exact: true }).first().click();
    await shot('10-budget-sheet');
  });
  await ctx.close();
}

await browser.close();
if (errors) {
  console.error(`${errors} problem(s)`);
  process.exit(1);
}

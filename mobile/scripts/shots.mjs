// Screenshots of every screen at iPhone size, from the web export.
// CI runs this. Locally: npx expo export --platform web, serve dist on 127.0.0.1:8081, then node scripts/shots.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://127.0.0.1:8081';
const OUT = 'shots';
mkdirSync(OUT, { recursive: true });

// CHANNEL=chrome uses an installed Chrome instead of Playwright's own browser.
const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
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
  await step('home crews', async () => {
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await scroll(page, 'home-scroll', 1120);
    await shot('02b-home-crews');
  });
  await step('builder want', async () => {
    const tid = (id) => page.locator(`[data-testid="${id}"]`);
    const next = () => page.getByText('Next', { exact: true }).click();
    await page.goto(BASE + '/start?verb=want', { waitUntil: 'networkidle' });
    await shot('11-start-what');
    await tid('what-input').fill('a choir for Christmas Eve');
    await shot('12-start-what-typed');
    await next(); // as you or a business
    await shot('13-start-as');
    await next(); // how many
    await shot('14-start-count');
    await next(); // how many of it (skippable)
    await shot('14a-start-qty');
    await page.getByText('3', { exact: true }).first().click();
    await tid('qty-unit').fill('carols');
    await shot('14a2-start-qty-set');
    await next(); // when
    await shot('14b-start-when');
    await next(); // where
    await shot('14c-start-where');
    await next(); // what changes hands
    await tid('give-free').click();
    await shot('14d-start-give');
    await next(); // free: no price question
    await shot('14e-start-deadline');
    await next(); // who
    await shot('14f-start-who');
    await next(); // check
    await shot('14g-start-check');
    await page.getByText('Publish', { exact: true }).click();
    await shot('14h-new-plan');
    // the bar is hidden on plan pages; this button goes Home and keeps the new plan
    await page.getByText('Share it with neighbours', { exact: true }).click();
    await page.locator('[data-testid="card-mine-8"]').waitFor();
    await page.locator('[data-testid="card-mine-8"]').scrollIntoViewIfNeeded();
    await shot('14i-home-new-plan');
    // close and open again: the plan is saved on the device
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('[data-testid="card-mine-8"]').waitFor({ timeout: 10000 });
    await page.locator('[data-testid="card-mine-8"]').scrollIntoViewIfNeeded();
    await shot('14m-home-after-reload');
  });
  await step('builder need', async () => {
    const tid = (id) => page.locator(`[data-testid="${id}"]`);
    const next = () => page.getByText('Next', { exact: true }).click();
    await page.goto(BASE + '/start?verb=need', { waitUntil: 'networkidle' });
    await tid('what-input').fill('move a sofa to my new flat');
    await next();
    await next(); // jobs
    await page.getByText('a strong pair of arms', { exact: true }).click();
    await shot('14j-start-jobs');
    for (let i = 0; i < 8; i++) await next(); // count, how many, when, where, give, price, deadline, who
    await shot('14k-start-need-check');
    await page.getByText('Publish', { exact: true }).click();
    await shot('14l-new-crew');
  });
  await step('plan states', async () => {
    await page.goto(BASE + '/crew/yoga-you', { waitUntil: 'networkidle' });
    await scroll(page, 'crew-scroll', 420);
    await shot('40-short-your-call');
    await page.getByText('Go anyway with 6', { exact: true }).click();
    await shot('41-go-anyway');
    await page.goto(BASE + '/crew/bike-morning', { waitUntil: 'networkidle' });
    await scroll(page, 'crew-scroll', 420);
    await shot('42-failed');
    await page.goto(BASE + '/crew/skip-railton', { waitUntil: 'networkidle' });
    await shot('43-split-filling');
    await page.getByText('I’m in', { exact: true }).click();
    await scroll(page, 'crew-scroll', 420);
    await shot('44-split-in');
    await page.goto(BASE + '/crew/litter-pick', { waitUntil: 'networkidle' });
    await shot('45-free-crew');
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await scroll(page, 'home-scroll', 1300);
    await shot('46-home-states');
    await scroll(page, 'home-scroll', 2100);
    await shot('47-home-states-crews');
    await page.locator('[data-testid="tab-search"]').click();
    await page.locator('[data-testid="search-input"]').fill('a pottery class');
    await shot('48-search-start-it');
    await page.locator('[data-testid="search-start-it"]').click();
    await shot('49-start-from-search');
  });
  await step('held spot', async () => {
    await page.goto(BASE + '/crew/bread-railton', { waitUntil: 'networkidle' });
    await shot('50-held-spot');
    await scroll(page, 'crew-scroll', 420);
    await shot('51-held-spot-scrolled');
    await page.getByText('Take my spot', { exact: true }).click();
    await shot('52-held-taken');
  });
  await step('what have you got', async () => {
    await page.goto(BASE + '/got', { waitUntil: 'networkidle' });
    await shot('15-got');
    await page.locator('[data-testid="have-wheels"]').click();
    await page.locator('[data-testid="have-tools"]').click();
    await scroll(page, 'got-scroll', 520);
    await shot('16-got-mix');
  });
  await step('crew', async () => {
    await page.goto(BASE + '/crew/toy-drive', { waitUntil: 'networkidle' });
    await shot('17-crew');
    await scroll(page, 'crew-scroll', 430);
    await shot('18-crew-scrolled');
    await page.getByText('Take the Holder slot', { exact: true }).click();
    await shot('19-id-check');
    for (const t of ['Photo ID', 'A quick selfie', 'Your street']) await page.getByText(t, { exact: true }).click();
    await page.getByText('Done. Take the Holder slot', { exact: true }).click();
    await shot('20-crew-happening');
    // the crew screen stays mounted under this one, with the same button
    await page.getByText('Open the crew room', { exact: true }).last().click();
    await shot('21-room');
    await page.locator('[data-testid="tick-clear"]').click();
    await page.getByText('I’m in', { exact: true }).click();
    await scroll(page, 'room-scroll', 400);
    await shot('22-room-in');
    await page.getByText('Book the handover', { exact: true }).click();
    await shot('23-handover');
    for (const i of [0, 1, 2]) await page.locator(`[data-testid="inside-${i}"]`).click();
    await scroll(page, 'handover-scroll', 600);
    await shot('24-handover-checked');
    await page.getByText(/^Confirm /).click();
    await shot('25-vouch');
    await page.locator('[data-testid="vouch-tunde-On time"]').click();
    await page.locator('[data-testid="vouch-tunde-Would crew again"]').click();
    await page.locator('[data-testid="vouch-grace-Kind"]').click();
    await scroll(page, 'vouch-scroll', 300);
    await shot('26-vouch-tapped');
  });
  await step('tabs', async () => {
    const tid = (id) => page.locator(`[data-testid="${id}"]`);
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await tid('tab-search').click();
    await shot('28-tab-search');
    await tid('tab-crews').click();
    await shot('29-tab-crews');
    await tid('tab-plus').click();
    await shot('30-start-sheet');
    await tid('start-need').click();
    await shot('31-start-from-sheet');
    await page.goto(BASE + '/you', { waitUntil: 'networkidle' });
    await shot('32-you');
    await tid('you-messages').click();
    await shot('33-you-messages');
    await page.goBack();
    await tid('you-crews').click();
    await tid('you-crew-toy-drive').click();
    await tid('you-role-Holder').click();
    await shot('34-you-holder-role');
    await page.goto(BASE + '/you/money?back=You', { waitUntil: 'networkidle' });
    await tid('you-payouts').click();
    await tid('you-bank').click();
    await shot('35-you-bank');
    await page.goto(BASE + '/you/settings?back=You', { waitUntil: 'networkidle' });
    await tid('you-appearance').click();
    // switch to the other look, so the theme really changes
    await tid(scheme === 'light' ? 'appearance-dark' : 'appearance-light').click();
    await shot('36-appearance-switched');
  });
  await step('van run', async () => {
    await page.goto(BASE + '/crew/van-run-croydon', { waitUntil: 'networkidle' });
    await shot('27-crew-van');
  });
  await ctx.close();
}

await browser.close();
if (errors) {
  console.error(`${errors} problem(s)`);
  process.exit(1);
}

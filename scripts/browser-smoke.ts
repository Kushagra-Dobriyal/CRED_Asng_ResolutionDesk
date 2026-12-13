import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';
import type { BrowserContext, Page } from 'playwright';
import { createApp } from '../apps/api/src/app.ts';
import { config, root } from '../apps/api/src/config.ts';
import { Store } from '../apps/api/src/store.ts';

const record = process.argv.includes('--record');
const screenshots = resolve(root, 'artifacts');
const recording = resolve(root, 'docs/demo/resolution-desk.webm');
const pause = (ms: number) => record ? new Promise(resolveTimer => setTimeout(resolveTimer, ms)) : Promise.resolve();
const checks: string[] = [];
config.APP_MODE = 'demo';
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
const db = new Store(':memory:');
db.seed();
const server = await new Promise<ReturnType<ReturnType<typeof createApp>['listen']>>(resolveServer => {
  const app = createApp(db, { serveWeb: true });
  const server = app.listen(0, '127.0.0.1', () => resolveServer(server));
});
const address = server.address();
assert.ok(address && typeof address !== 'string');
const base = 'http://127.0.0.1:' + address.port;
let desktop: BrowserContext | undefined;
let mobile: BrowserContext | undefined;

async function login(page: Page, role: string) {
  await page.goto(base);
  await page.getByRole('button', { name: new RegExp(role) }).click();
  await page.getByRole('heading', { name: 'Workspace overview' }).waitFor();
}
async function launch(page: Page, name: string) {
  await page.getByRole('button', { name: 'Scenario lab' }).click();
  await page.getByRole('button', { name: new RegExp(name) }).click();
  await page.getByRole('heading', { name, exact: true }).waitFor();
  await pause(1300);
}
async function supplyDetails(page: Page) {
  await page.getByRole('button', { name: 'Insert synthetic details' }).click();
  await page.getByRole('button', { name: 'Send message' }).click();
}
async function tab(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Request sections' }).getByRole('button', { name: new RegExp('^' + name) }).click();
}
async function section(page: Page, text: string) {
  await page.locator('summary').filter({ hasText: text }).first().click();
  await pause(3300);
}
try {
  mkdirSync(screenshots, { recursive: true });
  if (record) mkdirSync(dirname(recording), { recursive: true });
  desktop = await browser.newContext({ viewport: { width: 1440, height: 960 },
    ...(record ? { recordVideo: { dir: screenshots, size: { width: 1440, height: 960 } } } : {}) });
  const page = await desktop.newPage();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await login(page, 'Administrator');
  await pause(2500);

  await launch(page, 'Dashboard mismatch');
  await supplyDetails(page);
  await page.getByText('Ready for human verification', { exact: false }).waitFor();
  await pause(2200);
  await tab(page, 'Evidence');
  await section(page, 'Candidate passed regression checks');
  await page.getByText('ledger-includes-partial', { exact: true }).waitFor();
  await page.screenshot({ path: resolve(screenshots, 'evidence.png') });
  await tab(page, 'Ownership');
  await page.getByLabel('Verification note').fill('The synthetic totals and regression results are verified.');
  await page.getByRole('button', { name: 'Record outcome' }).click();
  await page.getByText('Resolved', { exact: true }).first().waitFor();
  checks.push('E1 browser evidence, diff, and verification');

  await launch(page, 'Agent productivity');
  await supplyDetails(page);
  await page.getByText('Awaiting approval', { exact: true }).waitFor();
  await tab(page, 'Requirements');
  await page.getByText('TBD · measure the manual workflow', { exact: false }).waitFor();
  await pause(2600);
  await page.getByRole('button', { name: 'Record review' }).click();
  await page.getByText('Approved by Jordan Lee', { exact: false }).waitFor();
  await tab(page, 'Ownership');
  await page.getByRole('button', { name: 'Create tickets' }).click();
  await page.locator('summary').filter({ hasText: 'Acceptance criterion 1' }).waitFor();
  await pause(2200);
  checks.push('E2 browser PRD approval and ticket creation');

  await launch(page, 'After-hours calling');
  await supplyDetails(page);
  await page.getByText('The current synthetic rule blocks outbound calls', { exact: false }).waitFor();
  await tab(page, 'Activity');
  await page.getByText('bug → config', { exact: true }).waitFor();
  await pause(2500);
  checks.push('E3 browser classification revision');

  await launch(page, 'Conflicting stakeholders');
  await page.getByRole('button', { name: 'Review conflict' }).click();
  await page.getByText('Include full phone numbers', { exact: true }).first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'Record review' }).isDisabled(), true);
  await pause(3000);
  checks.push('E4 browser conflicting positions and disabled approval');

  await launch(page, 'Failing fix');
  await page.getByText('Escalated', { exact: true }).waitFor();
  await tab(page, 'Evidence');
  await section(page, 'Candidate failed regression checks');
  await page.locator('details[open]').getByText('injected-contract-mismatch', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: /Dashboard mismatch/ }).first().waitFor();
  await page.screenshot({ path: resolve(screenshots, 'overview.png') });
  await pause(2500);
  checks.push('E5 browser test evidence and escalation');
  assert.deepEqual(errors, []);

  mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const phone = await mobile.newPage();
  await login(phone, 'Requester');
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await phone.getByRole('button', { name: 'Toggle navigation' }).click();
  await phone.getByRole('button', { name: 'Requests', exact: true }).click();
  await phone.getByRole('heading', { name: 'Requests', exact: true }).waitFor();
  await phone.getByRole('button', { name: 'New request' }).first().click();
  await phone.getByRole('textbox', { name: 'Request title' }).fill('Mobile reported delay');
  await phone.getByRole('textbox', { name: 'What happened?' }).fill('The synthetic report took thirty seconds to open.');
  await phone.getByRole('button', { name: 'Submit request' }).click();
  await phone.getByRole('heading', { name: 'Mobile reported delay' }).waitFor();
  await phone.reload();
  await phone.getByText('The synthetic report took thirty seconds to open.', { exact: true }).waitFor();
  await phone.screenshot({ path: resolve(screenshots, 'mobile.png') });
  checks.push('Mobile requester login, submission, and persistence after reload');
  console.log(checks.map(item => 'PASS · ' + item).join('\n'));

  if (record) {
    const video = page.video();
    assert.ok(video);
    await desktop.close();
    await video.saveAs(recording);
    console.log('Recorded docs/demo/resolution-desk.webm');
  }
} finally {
  await mobile?.close();
  await desktop?.close();
  await browser.close();
  await new Promise<void>((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()));
  db.close();
}

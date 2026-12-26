// Shared by the app checks: opens the game like a tablet and reports problems.
import { launch } from '../browser.mjs';

const browser = await launch(['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']);

export const result = { failed: false };

export function report(ok, words) {
  result.failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`);
}

/** The preview server answers a wrong address with the page itself, not with an error. */
const isMissing = (response) =>
  response.status() >= 400 ||
  (response.request().resourceType() !== 'document' && /text\/html/.test(response.headers()['content-type']));

export async function visit(settings) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  if (settings)
    await context.addInitScript((s) => localStorage.setItem('kina-settings', s), JSON.stringify(settings));
  const page = await context.newPage();
  page.on('pageerror', (e) => report(false, `page error: ${e.message}`));
  page.on('response', (r) => isMissing(r) && report(false, `missing file: ${r.url()}`));
  return { context, page };
}

export const ready = (page) => page.waitForFunction(() => window.ready, null, { timeout: 25_000 });

export const close = () => browser.close();

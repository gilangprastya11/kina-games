// Sound must start on a phone. A real iPhone only allows it while a finger
// lifts, so this check makes the browser just as strict.
import { ready, report, visit } from './visit.mjs';

/** Runs in the page before the game: sound may only start in these events. */
function strictLikeAnIPhone() {
  const ALLOWED = ['touchend', 'click', 'keydown'];
  const start = AudioContext.prototype.resume;
  let allowed = false;
  const Real = window.AudioContext;
  window.AudioContext = class extends Real {
    constructor(...options) {
      super(...options);
      super.suspend();
    }
    get state() {
      return allowed ? super.state : 'suspended';
    }
  };
  AudioContext.prototype.resume = function () {
    if (!ALLOWED.includes(window.event?.type)) return new Promise(() => {});
    allowed = true;
    return start.call(this);
  };
  Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } });
}

export async function touchSound(url) {
  const { context, page } = await visit();
  await context.addInitScript(strictLikeAnIPhone);
  await page.goto(url);
  await ready(page);
  await page.locator('.toy').nth(2).tap();
  await page
    .waitForFunction(() => window.kina.sound() === 'running', null, { timeout: 5000 })
    .then(() => report(true, 'sound starts at the first tap, also on a strict phone'))
    .catch(() => report(false, 'no sound after the first tap on a strict phone'));
  const mode = await page.evaluate(() => navigator.audioSession.type);
  report(mode === 'playback', 'the silent switch of an iPhone does not mute the game');
}

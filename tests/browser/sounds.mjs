// Listens to the mixing desk while every sound is played once, and to the
// music, the nature sounds and the voice. Needs the development server.
//   node tests/browser/sounds.mjs
import { launch } from './browser.mjs';

const URL = process.env.KINA_URL ?? 'http://localhost:5199/';
setTimeout(() => {
  console.log('Stopped after 90 seconds.');
  process.exit(1);
}, 90_000).unref();

const browser = await launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(URL);
await page.waitForFunction(() => window.allLoaded, null, { timeout: 40_000 });
await page.mouse.click(5, 5); // the first touch switches the sound on

const levels = await page.evaluate(async () => {
  // The very same modules the game uses, not a second copy of them.
  const loaded = performance.getEntriesByType('resource').map((r) => r.name);
  const core = (file) => import(loaded.findLast((url) => url.includes(`/src/core/${file}`)));
  const { audioContext, channel } = await core('audio.js');
  const { sfx, animalSound, bell, bow } = await core('sfx.js');
  const { playMusic, stopMusic } = await core('music.js');
  const { playAmbience } = await core('ambience.js');
  const { say } = await core('voice.js');
  const ac = audioContext();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const listen = (name) => {
    const ear = ac.createAnalyser();
    ear.fftSize = 2048;
    channel(name).connect(ear);
    const wave = new Float32Array(2048);
    /** The loudest moment within `ms`, in decibels. */
    return async (ms) => {
      let top = 0;
      for (const end = performance.now() + ms; performance.now() < end; await wait(20)) {
        ear.getFloatTimeDomainData(wave);
        top = Math.max(top, Math.sqrt(wave.reduce((a, x) => a + x * x, 0) / 2048));
      }
      return Math.round(20 * Math.log10(top + 1e-6));
    };
  };
  const result = {};
  const effects = listen('effects');
  const all = { ...sfx, ...animalSound, bell: () => bell(84), bow: () => bow(76) };
  for (const [name, play] of Object.entries(all)) {
    play();
    result[name] = await effects(320);
    await wait(180);
  }
  const back = listen('back');
  stopMusic();
  playAmbience(null);
  await wait(1200);
  playAmbience('meadow');
  result.NATURE = await back(3500);
  playAmbience(null);
  await wait(1200);
  playMusic('twinkle');
  result.MUSIC = await back(3500);
  const voice = listen('voice');
  say('Selamat pagi, Kina!');
  result.VOICE = await voice(1500);
  return result;
});
await browser.close();

console.log(
  Object.entries(levels)
    .map(([name, db]) => `${name} ${db}`)
    .join('  '),
);
const silent = Object.keys(levels).filter((name) => levels[name] < -55);
const loud = Object.keys(levels).filter((name) => levels[name] > -8);
console.log(silent.length ? `FAIL silent: ${silent}` : 'ok   every sound plays');
console.log(loud.length ? `FAIL too loud: ${loud}` : 'ok   nothing is too loud');
errors.forEach((e) => console.log(`FAIL page error: ${e}`));
process.exit(silent.length || loud.length || errors.length ? 1 : 0);

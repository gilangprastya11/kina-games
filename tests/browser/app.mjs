// Checks the built game; each check has its own file in app/.
// Needs `npm run build` and `npm run preview`.
//   node tests/browser/app.mjs                  # all checks
//   node tests/browser/app.mjs memory update    # only these
import { homeSong } from './app/home-song.mjs';
import { memory } from './app/memory.mjs';
import { offline } from './app/offline.mjs';
import { recording } from './app/recording.mjs';
import { rest } from './app/rest.mjs';
import { switchVersion } from './app/switch-version.mjs';
import { touchSound } from './app/touch-sound.mjs';
import { update } from './app/update.mjs';
import { close, report, result } from './app/visit.mjs';

const URL = process.env.KINA_URL ?? 'http://localhost:5198/';
const checks = { offline, recording, rest, memory, update, switchVersion, touchSound, homeSong };
const chosen = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(checks);

setTimeout(() => {
  console.log('Stopped after 60 seconds.');
  process.exit(1);
}, 60_000).unref();

const run = (name) => checks[name](URL).catch((e) => report(false, `${name}: ${e.message.split('\n')[0]}`));
await Promise.all(chosen.map(run));
await close();
process.exit(result.failed ? 1 : 0);

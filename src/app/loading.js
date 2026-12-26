// What is downloaded when. The menu shows first; a game waits only for its own
// models; everything else arrives quietly while Kina looks around.
import { inBackground, urgent } from '../core/background.js';
import { familyVoiceJobs } from '../core/family-voice.js';
import { loadSounds } from '../core/sounds.js';
import { loadWorld } from '../core/world.js';
import { GAMES } from '../games/index.js';
import { NEEDS, VISITORS } from '../games/needs.js';
import { loadModel, loadModels } from '../kit/models.js';

/** The hand that shows what to do can appear in every game. */
const HELPING_HAND = ['props/pointer', 'props/cuff'];

/** Everything one game needs before it can start. */
export const loadGame = (game) =>
  urgent(
    Promise.all([
      loadModels(NEEDS[game.id]),
      // Without its picture a game still works, on a plain sky.
      game.place && loadWorld(game.place).catch(() => {}),
    ]),
  );

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Family members who come after the first round. Keeps trying until they are there. */
export async function loadVisitors(game) {
  for (;;) {
    try {
      return await loadModels(VISITORS[game.id]);
    } catch {
      await wait(2000);
    }
  }
}

/** The rest: sounds and voice first, then the models in the order of the shelf. */
export function loadTheRest() {
  const models = new Set([
    ...HELPING_HAND,
    ...GAMES.flatMap((game) => [...NEEDS[game.id], ...VISITORS[game.id]]),
  ]);
  return inBackground([
    loadSounds,
    ...familyVoiceJobs(),
    ...[...models].map((file) => () => loadModel(file)),
  ]);
}

/** Saves the whole game on the device. Starts last, because it reads every file. */
export function saveForOffline() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
}

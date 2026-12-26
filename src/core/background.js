// Quiet downloads while Kina is already playing. Only a few run at the same
// time, and none starts while she is waiting for a game.
const AT_ONCE = 3;

let waiting = null; // the game she is waiting for

/** Something she waits for: background downloads step aside until it is done. */
export async function urgent(promise) {
  waiting = promise;
  try {
    return await promise;
  } finally {
    if (waiting === promise) waiting = null;
  }
}

/** Run all jobs in order. A job that fails is skipped: it is tried again when needed. */
export async function inBackground(jobs) {
  const queue = [...jobs];
  const skip = () => {};
  const worker = async () => {
    while (queue.length) {
      while (waiting) await waiting.catch(skip);
      const job = queue.shift();
      if (job) await job().catch(skip);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}

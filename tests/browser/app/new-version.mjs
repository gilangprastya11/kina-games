// Shared by the checks of updates: a new version of the game appears online.
/** Puts a new version online in which one file is different. */
export async function publishUpdate(site, file, text) {
  const worker = await site.read('sw.js');
  site.change(file, text);
  site.change(
    'sw.js',
    worker.replace(/'kina-[0-9a-f]+'/, "'kina-next'").replace(/(FILES_VERSION = )'\w+'/, "$1'next'"),
  );
}

/** Lets the page find the new version and waits until the old files are gone. */
export const installUpdate = (page) =>
  page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration()).update();
    for (let i = 0; i < 100; i++) {
      if ((await caches.keys()).join() === 'kina-next') return;
      await new Promise((done) => setTimeout(done, 200));
    }
    throw new Error('the new version was not installed');
  });
